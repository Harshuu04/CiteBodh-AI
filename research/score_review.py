"""Usage: python -m research.score_review path/to/review.json"""
import json
import statistics
import sys
from pathlib import Path

def score(rows):
    if not rows:
        raise ValueError("No review rows.")
    for i,r in enumerate(rows):
        if not (type(r.get("answer_correct")) is bool and type(r.get("claims")) is int
                and type(r.get("supported")) is int and 0<=r["supported"]<=r["claims"]):
            raise ValueError(f"Review row {i+1} first. Fill claims, supported and answer_correct.")
    claims=sum(r["claims"] for r in rows)
    supported=sum(r["supported"] for r in rows)
    answering=[r for r in rows if r["claims"]]
    return dict(answer_accuracy=statistics.mean(r["answer_correct"] for r in rows),
                faithfulness=supported/claims if claims else None,
                hallucination_rate=statistics.mean(r["supported"]<r["claims"] for r in answering) if answering else None,
                average_response_ms=statistics.mean(r["response_ms"] for r in rows),
                reviewed=len(rows),answering=len(answering))


if __name__=="__main__":
    print(json.dumps(score(json.loads(Path(sys.argv[1]).read_text(encoding="utf8"))),indent=2))
