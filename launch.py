"""Run the packaged web client and the API in one local Python process."""
from pathlib import Path
import argparse
import os
import socket
import sys
import threading
import time
import webbrowser
import uvicorn


def open_when_ready(port):
    for _ in range(60):
        try:
            with socket.create_connection(("127.0.0.1", port),timeout=0.25):
                webbrowser.open(f"http://127.0.0.1:{port}")
                return
        except OSError:
            time.sleep(0.25)


if __name__ == "__main__":
    os.chdir(Path(__file__).resolve().parent)
    parser = argparse.ArgumentParser(description="Start CiteBodh AI")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()
    if not 1 <= args.port <= 65535:
        parser.error("Port must be between 1 and 65535.")
    try:
        with socket.socket() as probe:
            probe.bind(("127.0.0.1", args.port))
    except OSError:
        sys.exit(f"Port {args.port} is in use. Choose another using python launch.py --port 8001")
    if not args.no_browser:
        threading.Thread(target=open_when_ready, args=(args.port,), daemon=True).start()
    print(f"CiteBodh AI is starting at http://127.0.0.1:{args.port}   (Ctrl+C to stop)",flush=True)
    uvicorn.run("app.main:app",host="127.0.0.1",port=args.port)
