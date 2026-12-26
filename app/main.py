"""CiteBodh AI HTTP API and same-origin web client."""
import json
import os
import re
import time
import logging
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from typing import Literal, Annotated
from urllib.parse import quote, urlsplit

from fastapi import FastAPI, HTTPException, UploadFile, Form, Response, Request, Depends, BackgroundTasks, Query
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from . import auth, documents, rag, study
from .db import connect, initialize, now, ROOT, uid


def expire_demo_workspaces():
    """Reclaim temporary demos with expired or revoked sessions."""
    with rag.INDEX_LOCK, connect() as db:
        old = (datetime.now(timezone.utc)-timedelta(days=7)).isoformat()
        stale = db.all("""SELECT id FROM users WHERE demo=1 AND created<?
                 AND NOT EXISTS (SELECT 1 FROM sessions WHERE owner=users.id AND expires>?)""",
                       old, int(time.time()))
        for row in stale:
            try:
                for doc in db.all("SELECT id FROM documents WHERE owner=?",row["id"]):
                    rag.remove_vectors(row["id"],doc["id"])
            except Exception:
                logging.exception("Demo cleanup postponed until vector storage is available")
                continue
            db.run("DELETE FROM users WHERE id=? AND demo=1",row["id"])


@asynccontextmanager
async def lifespan(app):
    initialize()
    expire_demo_workspaces()
    yield


app = FastAPI(title="CiteBodh AI", version="1.0.0", lifespan=lifespan)
User = Annotated[str, Depends(auth.current)]
DEMO = os.getenv("ALLOW_DEMO", "1") == "1"


@app.middleware("http")
async def boundaries(request: Request, call_next):
    if request.method not in ("HEAD", "GET", "OPTIONS"):
        origin = request.headers.get("origin")
        if origin and urlsplit(origin).netloc != request.headers.get("host"):
            return JSONResponse({"detail": "Cross-origin request rejected."}, status_code=403)
        if int(request.headers.get("content-length", 0)) > documents.MAX_FILE + 65536:
            return JSONResponse({"detail": "Maximum upload size is 25 MB."}, status_code=413)
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "SAMEORIGIN"
    response.headers["Referrer-Policy"] = "no-referrer"
    if request.url.path not in ("/docs", "/redoc", "/docs/oauth2-redirect"):
        response.headers["Content-Security-Policy"] = ("default-src 'self'; style-src 'self' 'unsafe-inline'; "
        "img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'self'")
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "private, no-store"
    return response


class Login(BaseModel):
    email: str = Field(max_length=254)
    password: str = Field(min_length=8, max_length=200)


class Register(Login):
    name: str = Field(min_length=1, max_length=64)


class Profile(BaseModel):
    name: str = Field(max_length=64)
    language: str = auth.LANGUAGES[0]


class Title(BaseModel):
    title: str = Field(min_length=1, max_length=160)


class Chat(BaseModel):
    question: str = Field(min_length=1, max_length=1600)
    documents: list[str] = Field(default_factory=list, max_length=100)
    thread: str | None = None
    style: Literal["Concise", "Standard", "Exam"] = "Standard"
    language: str = auth.LANGUAGES[0]


class Create(BaseModel):
    document_id: str
    count: int = Field(5, ge=1, le=20)
    difficulty: Literal["Easy", "Standard", "Hard"] = "Standard"
    detailed: bool = False


class Attempt(BaseModel):
    choices: list[int] = Field(max_length=20)


class Review(BaseModel):
    pos: int
    known: bool


class EditNotes(BaseModel):
    texts: list[Annotated[str, Field(min_length=1, max_length=5000)]] = Field(max_length=12)


@app.get("/api/health")
def health():
    with connect() as db:
        db.one("SELECT 1 AS ok")
    return dict(status="ok", demo=DEMO, ai=rag.AI, ocr=bool(documents.TESSERACT))


@app.post("/api/register")
def register(data: Register, response: Response):
    with connect() as db:
        return auth.session(db, auth.register_user(db, data.name, data.email, data.password), response)


@app.post("/api/login")
def login(data: Login, response: Response):
    with connect() as db:
        return auth.session(db, auth.login_user(db, data.email, data.password), response)


@app.post("/api/logout")
def logout(request: Request, response: Response, owner: User):
    with connect() as db:
        db.run("DELETE FROM sessions WHERE id=? AND owner=?", request.state.sid, owner)
    response.delete_cookie(auth.COOKIE)
    return {"ok": True}


@app.post("/api/demo")
def demo(response: Response, tasks: BackgroundTasks):
    if not DEMO:
        raise HTTPException(403, "Demo is disabled.")
    owner = uid()
    dt = datetime.now(timezone.utc)
    docs = []
    with connect() as db:
        db.run("INSERT INTO users VALUES (?,?,?,?,?,?,?)", owner, "Aarav Sharma", None, None, auth.LANGUAGES[0], 1, now())
        for i, (title, subject) in enumerate([
            ("Machine Learning Fundamentals", "Machine Learning"), ("Computer Networks", "Networking"),
            ("Database Management Systems", "Databases"), ("Operating Systems", "Operating Systems")]):
            path = ROOT / "examples" / (title + ".pdf")
            raw = path.read_bytes()
            doc = documents.insert(db, owner, path.name, raw, subject, documents.extract(raw, "pdf"),
                                   (dt - timedelta(hours=[2,5,26,49][i])).isoformat())
            docs.append(doc)
            if rag.AI:
                tasks.add_task(rag.index_document, owner, doc)
        # The demo history is illustrative and isolated per session.
        for day, count in enumerate([4,7,3,6,5,2,4,2,5,1,3,6,4,1]):
            for j in range(count):
                db.event(owner, ("chat","review","notes")[j % 3], (dt - timedelta(days=day)).isoformat())
    for i, doc in enumerate(docs[:3]):
        rows = documents.passages(owner, [doc])
        with connect() as db:
            when = (dt-timedelta(days=i+1)).isoformat()
            item = study.create(db, rows, "quiz", when=when)
            data = study.fetch(db, owner, item, True)
            ans = [(q["correct"] + (j >= [4,3,5][i])) % 4 for j, q in enumerate(data["items"])]
            study.grade(db, owner, item, ans, when)
            study.create(db, rows, ["notes","flashcards","summary"][i], when=when)
    with connect() as db:
        return auth.session(db, owner, response)


@app.get("/api/me")
def me(owner: User):
    with connect() as db:
        user = db.one("SELECT name,email,language,demo FROM users WHERE id=?", owner)
    return {**user, "ai": rag.AI, "model": rag.MODEL if rag.AI else None, "languages": auth.LANGUAGES,
            "ocr": bool(documents.TESSERACT), "allow_demo": DEMO}


@app.patch("/api/me")
def profile(data: Profile, owner: User):
    if data.language not in auth.LANGUAGES or not data.name.strip():
        raise HTTPException(422, "Check the name and language fields.")
    with connect() as db:
        db.run("UPDATE users SET name=?, language=? WHERE id=?", data.name.strip(), data.language, owner)
    return me(owner)


@app.post("/api/upload")
def upload(file: UploadFile, owner: User, tasks: BackgroundTasks, subject: str = Form("General", max_length=60)):
    raw = file.file.read(documents.MAX_FILE + 1)
    name = re.sub(r"[\x00-\x1f]", "", (file.filename or "").strip())
    if len(name) > 220 or "." not in name:
        raise HTTPException(422, "Use a filename up to 220 characters including its extension.")
    pages = documents.extract(raw, name.rsplit(".", 1)[-1].lower())
    with connect() as db:
        doc = documents.insert(db, owner, name, raw, subject, pages)
        result = documents.owned(db, owner, doc)
    if rag.AI:
        tasks.add_task(rag.index_document, owner, doc)
    return {**result, "blank_pages": sum(not p for p in pages)}


@app.get("/api/documents")
def library(owner: User):
    with connect() as db:
        return db.all(documents.DOCS + " ORDER BY d.created DESC", owner)


@app.post("/api/documents/{doc}/index")
def index(owner: User, doc: str, tasks: BackgroundTasks):
    if not rag.AI:
        raise HTTPException(409, "Enable Ollama mode first.")
    with connect() as db:
        documents.owned(db, owner, doc)
    tasks.add_task(rag.index_document, owner, doc)
    return {"ok": True}


@app.patch("/api/documents/{doc}")
def rename(doc: str, data: Title, owner: User):
    with connect() as db:
        item = documents.owned(db, owner, doc)
        title = re.sub(r"[\\/\x00-\x1f]", "", data.title).strip()
        if not title:
            raise HTTPException(422, "Enter a document name.")
        if not title.lower().endswith("." + item["kind"]):
            title += "." + item["kind"]
        db.run("UPDATE documents SET name=? WHERE id=? AND owner=?", title, doc, owner)
        db.run("UPDATE materials SET title=? WHERE doc=?", title.rsplit(".",1)[0], doc)
    return {"ok": True}


@app.get("/api/documents/{doc}/file")
def original(doc: str, owner: User):
    with connect() as db:
        item = documents.owned(db, owner, doc)
        content = db.one("SELECT content FROM documents WHERE id=? AND owner=?", doc, owner)["content"]
    return Response(bytes(content), media_type="application/octet-stream",
                    headers={"Content-Disposition": "attachment; filename*=UTF-8''" + quote(item["name"], safe="")})


@app.get("/api/documents/{doc}/pages/{page}")
def page_view(doc: str, page: int, owner: User, image: bool = False):
    with connect() as db:
        item = documents.owned(db, owner, doc)
        if not 1 <= page <= item["pages"]:
            raise HTTPException(404, "Page not found.")
        if image and item["kind"] == "pdf":
            raw = db.one("SELECT content FROM documents WHERE id=? AND owner=?", doc, owner)["content"]
            return Response(documents.render(bytes(raw), page), media_type="image/png")
        text = db.all("SELECT body FROM chunks WHERE doc=? AND page=? ORDER BY seq", doc, page)
    return {"text": "\n\n".join(r["body"] for r in text)}


@app.delete("/api/documents/{doc}")
def delete_doc(doc: str, owner: User):
    with rag.INDEX_LOCK, connect() as db:
        documents.owned(db, owner, doc)
        rag.remove_vectors(owner, doc)
        for t in db.all("SELECT id,scope FROM conversations WHERE owner=?", owner):
            if doc in json.loads(t["scope"]) or db.one("""SELECT c.doc FROM citations c JOIN messages m ON
                    c.message=m.id WHERE m.thread=? AND c.doc=?""", t["id"], doc):
                db.run("DELETE FROM conversations WHERE id=? AND owner=?", t["id"], owner)
        db.run("DELETE FROM documents WHERE id=? AND owner=?", doc, owner)
    return {"ok": True}


def thread_info(db, owner, thread):
    t = db.one("SELECT id,title,scope,updated FROM conversations WHERE id=? AND owner=?", thread, owner)
    if not t:
        raise HTTPException(404, "Conversation not found.")
    t["scope"] = json.loads(t["scope"])
    return t


@app.post("/api/chat")
def chat(data: Chat, owner: User):
    question = data.question.strip()
    if not question or data.language not in auth.LANGUAGES:
        raise HTTPException(422, "Check the question and language.")
    tid = data.thread or uid()
    scope = data.documents
    previous = ""
    if data.thread:
        with connect() as db:
            t = thread_info(db, owner, tid)
            scope = t["scope"]
            row = db.one("SELECT body FROM messages WHERE thread=? AND role='user' ORDER BY created DESC LIMIT 1", tid)
            previous = row["body"] if row else ""
    answer, refs, engine = rag.answer(owner, scope, question, data.language, data.style, previous)
    with connect() as db:
        if not data.thread:
            db.run("INSERT INTO conversations VALUES (?,?,?,?,?)", tid, owner, question[:75], json.dumps(scope), now())
        else:
            thread_info(db, owner, tid)
            db.run("UPDATE conversations SET updated=? WHERE id=?", now(), tid)
        db.run("INSERT INTO messages VALUES (?,?,?,?,?,?)", uid(), tid, "user", question, "", now())
        msg = uid()
        db.run("INSERT INTO messages VALUES (?,?,?,?,?,?)", msg, tid, "assistant", answer, engine, now())
        for i, r in enumerate(refs):
            db.run("INSERT INTO citations VALUES (?,?,?,?,?)", msg, r["doc"], i, r["page"], r["quote"])
        db.event(owner, "chat")
    return {"thread": tid, "answer": answer, "citations": refs, "engine": engine}


@app.get("/api/history")
def history(owner: User):
    with connect() as db:
        return db.all("SELECT id,title,updated FROM conversations WHERE owner=? ORDER BY updated DESC", owner)


@app.get("/api/history/{thread}")
def conversation(thread: str, owner: User):
    with connect() as db:
        t = thread_info(db, owner, thread)
        messages = db.all("SELECT * FROM messages WHERE thread=? ORDER BY created", thread)
        for m in messages:
            m["citations"] = db.all("""SELECT c.doc,c.page,c.quote,d.name,d.kind FROM citations c
                JOIN documents d ON c.doc=d.id WHERE c.message=? AND d.owner=? ORDER BY c.pos""", m["id"], owner)
        return {**t, "messages": messages}


@app.delete("/api/history/{thread}")
def forget(thread: str, owner: User):
    with connect() as db:
        thread_info(db, owner, thread)
        db.run("DELETE FROM conversations WHERE id=? AND owner=?", thread, owner)
    return {"ok": True}


@app.get("/api/materials")
def materials(owner: User):
    with connect() as db:
        return db.all(study.MATERIALS + " ORDER BY m.created DESC", owner)


def new_set(data, owner, kind):
    rows = documents.passages(owner, [data.document_id])
    with connect() as db:
        documents.owned(db, owner, data.document_id)
        mid = study.create(db, rows, kind, data.count, data.difficulty)
        if kind in ("notes","summary"):
            db.event(owner, "notes")
        return study.fetch(db, owner, mid)


@app.post("/api/summary")
def summary(data: Create, owner: User):
    return new_set(data, owner, "notes" if data.detailed else "summary")


@app.post("/api/quiz")
def quiz(data: Create, owner: User):
    return new_set(data, owner, "quiz")


@app.post("/api/flashcards")
def flashcards(data: Create, owner: User):
    return new_set(data, owner, "flashcards")


@app.get("/api/materials/{mid}")
def material(mid: str, owner: User):
    with connect() as db:
        return study.fetch(db, owner, mid)


@app.patch("/api/materials/{mid}")
def edit_notes(mid: str, data: EditNotes, owner: User):
    with connect() as db:
        m = study.fetch(db, owner, mid)
        if m["kind"] not in ("notes","summary") or len(data.texts) != len(m["items"]):
            raise HTTPException(422, "Check the number of notes.")
        for item, text in zip(m["items"], data.texts):
            item["text"] = text
        db.run("UPDATE materials SET payload=? WHERE id=?", json.dumps({"items": m["items"], "edited": True}), mid)
        return study.fetch(db, owner, mid)


@app.delete("/api/materials/{mid}")
def delete_set(mid: str, owner: User):
    with connect() as db:
        study.fetch(db, owner, mid)
        db.run("DELETE FROM materials WHERE id=?", mid)
    return {"ok": True}


@app.post("/api/quiz/{mid}/submit")
def submit(mid: str, data: Attempt, owner: User):
    with connect() as db:
        return study.grade(db, owner, mid, data.choices)


@app.post("/api/flashcards/{mid}/review")
def review(mid: str, data: Review, owner: User):
    with connect() as db:
        m = study.fetch(db, owner, mid)
        if m["kind"] != "flashcards" or not 0 <= data.pos < len(m["items"]):
            raise HTTPException(422, "Invalid card.")
        db.run("""INSERT INTO reviews VALUES (?,?,?,?) ON CONFLICT(material,pos)
               DO UPDATE SET known=excluded.known,updated=excluded.updated""", mid, data.pos, int(data.known), now())
        db.event(owner, "review")
    return {"ok": True}


@app.get("/api/analytics")
def analytics(owner: User, offset: int = Query(0, ge=-840, le=840)):
    with connect() as db:
        return study.stats(db, owner, offset)


app.mount("/", StaticFiles(directory=ROOT / "frontend" / "dist", html=True), name="web")
