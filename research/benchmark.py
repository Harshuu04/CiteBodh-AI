"""Run with python -m research.benchmark [--ai] [--k 3] [--out PATH]."""
import argparse
import json
import os
import statistics
import tempfile
import time
from pathlib import Path


def evaluate():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ai",action="store_true",help="Compare real embeddings, BM25 and hybrid search")
    parser.add_argument("--answers",action="store_true",help="Write claims for independent human assessment")
    parser.add_argument("--k",type=int,default=3,choices=range(1,11))
    parser.add_argument("--out",type=Path,default=Path("research/output"))
    args=parser.parse_args()
    # Keep benchmark inputs independent from users' material and running vector indexes.
    tmp=tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
    os.environ.update(CITEBODH_DATA=tmp.name,CITEBODH_AI="1" if args.ai else "0",DATABASE_URL="")
    from app import documents,rag
    from app.db import ROOT,initialize,connect,uid,now
    initialize()
    owner=uid()
    docs=[]
    with connect() as db:
        db.run("INSERT INTO users VALUES (?,?,?,?,?,?,?)",owner,"Research",None,None,"English",1,now())
        for path in sorted((ROOT/"examples").glob("*.pdf")):
            raw=path.read_bytes()
            docs.append(documents.insert(db,owner,path.name,raw,"Benchmark",documents.extract(raw,"pdf")))
    methods=["bm25"]
    if args.ai:
        methods.extend(["semantic","hybrid"])
        for doc in docs:
            rag.index_document(owner,doc)
    rows=documents.passages(owner,docs)
    if args.ai and not all(r["indexed"] for r in rows):
        raise SystemExit("No valid vector benchmark. Fix Ollama/EmbeddingGemma indexing and retry.")
    queries=json.loads((ROOT/"research/questions.json").read_text())
    report={"questions":len(queries),"k":args.k,"embedding_model":rag.EMBED if args.ai else None,"methods":{}}
    cases=[]
    for method in methods:
        values=[]
        for question,title,page in queries:
            before=time.perf_counter()
            ranking,_=rag.rank(question,rows,owner,method,k=args.k,strict=True)
            elapsed=1000*(time.perf_counter()-before)
            ranked=[(r["name"],r["page"]) for r in ranking]
            expected=(title+".pdf",page)
            hits=int(expected in ranked)
            precision=hits/args.k
            recall=hits
            values.append(dict(top1_accuracy=int(expected in ranked[:1]),precision=precision,
                               recall=recall,f1=(2*precision*recall/(precision+recall) if hits else 0),
                               hit_rate=hits,retrieval_ms=elapsed))
            cases.append(dict(method=method,query=question,expected=expected,retrieved=ranked,**values[-1]))
        report["methods"][method]={k:round(statistics.mean(x[k] for x in values),5) for k in values[0]}
    args.out.mkdir(parents=True,exist_ok=True)
    for name,data in [("metrics",report),("retrieval",cases)]:
        (args.out/(name+".json")).write_text(json.dumps(data,indent=2),encoding="utf8")
    print(json.dumps(report,indent=2))
    if args.answers:
        questions=[q[0] for q in queries]+["What is the capital of Paraguay?","How many moons orbit Mars?"]
        review=[]
        for q in questions:
            start=time.perf_counter()
            text,refs,engine=rag.answer(owner,docs,q,"English","Standard")
            review.append({"question":q,"engine":engine,"answer":text,"citations":refs,
                           "response_ms":round((time.perf_counter()-start)*1000,2),
                           "claims":None,"supported":None,"answer_correct":None})
        (args.out/"review.json").write_text(json.dumps(review,indent=2,ensure_ascii=False),encoding="utf8")
        print("Review rows written. Score the claims before running research.score_review.")
    tmp.cleanup()


if __name__=="__main__":
    evaluate()
