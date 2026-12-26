"""Run separately with python -m tests.live_ai inside the Compose app."""
import os
import time
from pathlib import Path
import httpx

def main():
    root=os.getenv("CITEBODH_URL","http://127.0.0.1:8000")+"/api/"
    pdf=Path(__file__).resolve().parents[1]/"examples"/"Machine Learning Fundamentals.pdf"
    with httpx.Client(base_url=root,timeout=240,trust_env=False) as c:
        health=c.get("health").raise_for_status().json()
        if not health["ai"] or not health["demo"]:
            raise RuntimeError("Run with CITEBODH_AI=1 and ALLOW_DEMO=1.")
        c.post("demo").raise_for_status()
        try:
            doc=c.post("upload",files={"file":(pdf.name,pdf.read_bytes())}).raise_for_status().json()["id"]
            deadline=time.monotonic()+600
            while time.monotonic()<deadline:
                docs=c.get("documents").raise_for_status().json()
                if any(f["id"]==doc and f["indexed"] for f in docs):
                    break
                time.sleep(4)
            else:
                raise RuntimeError("The selected document failed to index. Check the Ollama logs.")
            data=c.post("chat",json={"question":"What is supervised learning?","documents":[doc],
                                     "language":"English","style":"Concise"}).raise_for_status().json()
            print(data)
            if "Hybrid" not in data["engine"] or "Source excerpts" in data["engine"]:
                raise RuntimeError("A fallback ran. Check Ollama, Chroma and model output.")
            assert data["citations"] and data["citations"][0]["page"]==1
            print("Live embedding, hybrid retrieval and verified model citation succeeded.")
        finally:
            c.post("logout").raise_for_status()


if __name__=="__main__":
    main()
