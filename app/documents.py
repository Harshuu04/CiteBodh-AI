import io
import re
import shutil
import os
import subprocess
import threading
import zipfile
from pathlib import Path
from fastapi import HTTPException
from pypdf import PdfReader
from .db import uid, now, connect

MAX_FILE = 25 * 1024 * 1024
MAX_PAGES = 500
MAX_CHARS = 2500000
PDF_LOCK = threading.Lock()  # PDFium is not thread safe
TESSERACT = os.getenv("TESSERACT_CMD") or shutil.which("tesseract")


def render(raw, page, scale=1.55):
    import pypdfium2 as pdfium
    with PDF_LOCK, pdfium.PdfDocument(raw) as pdf:
        p = pdf[page - 1]
        scale = min(scale, 2400 / max(p.get_size()))
        img = p.render(scale=scale)
        output = io.BytesIO()
        img.to_pil().convert("RGB").save(output, format="PNG")
        img.close()
        p.close()
        return output.getvalue()


def ocr(raw, page):
    if not TESSERACT:
        return ""
    try:
        out = subprocess.run([TESSERACT, "stdin", "stdout", "-l", os.getenv("OCR_LANG", "eng")],
                             input=render(raw, page, 2.5), timeout=35, capture_output=True)
        if out.returncode:
            return ""
        return out.stdout.decode("utf-8", "replace")
    except (OSError, subprocess.TimeoutExpired):
        return ""


def split_text(text, limit=3200):
    text = text.strip()
    while len(text) > limit:
        end = max(text.rfind(sep, limit // 2, limit) for sep in ["\n", " ", "।"])
        end = end + 1 if end >= 0 else limit
        yield text[:end].strip()
        text = text[end:].strip()
    if text:
        yield text


def extract(raw, kind):
    if not raw or len(raw) > MAX_FILE:
        raise HTTPException(413, "Choose a nonempty file up to 25 MB.")
    pages = []
    try:
        if kind == "pdf":
            pdf = PdfReader(io.BytesIO(raw))
            if pdf.is_encrypted and not pdf.decrypt(""):
                raise HTTPException(422, "Unlock the PDF before uploading.")
            if len(pdf.pages) > MAX_PAGES:
                raise HTTPException(413, "Split this PDF into files of at most 500 pages.")
            size = 0
            for n, page in enumerate(pdf.pages, 1):
                text = (page.extract_text() or "").strip()
                if len(text) < 20:
                    resources = page.get("/Resources")
                    if not text or (resources and "/XObject" in resources.get_object()):
                        text = ocr(raw, n).strip() or text
                size += len(text)
                if size > MAX_CHARS:
                    raise HTTPException(413, "Too much text. Upload one chapter at a time.")
                if text.startswith("CiteBodh AI") and "LESSON" in text[:100]:
                    text = re.sub(r"^CiteBodh AI[^\n]*\nLESSON\s+\d+\n", "", text)
                    text = text.split("CiteBodh AI   /   Study series")[0].strip()
                pages.append(text)
        elif kind in ("txt", "md", "docx"):
            if kind == "docx":
                from docx import Document
                with zipfile.ZipFile(io.BytesIO(raw)) as z:
                    if sum(i.file_size for i in z.infolist()) > 60 * 1024**2:
                        raise HTTPException(413, "The expanded DOCX exceeds 60 MB.")
                doc = Document(io.BytesIO(raw))
                text = "\n".join([p.text for p in doc.paragraphs] +
                                 [" | ".join(c.text for c in r.cells) for t in doc.tables for r in t.rows])
            else:
                text = raw.decode("utf-8-sig")
                if "\0" in text:
                    raise ValueError()
            if len(text) > MAX_CHARS:
                raise HTTPException(413, "Too much text. Upload one chapter at a time.")
            pages = [s for part in text.split("\f") for s in split_text(part)]
        else:
            raise HTTPException(415, "Supported types are PDF, DOCX, TXT and Markdown.")
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(422, "Could not read this document. Check the format and file integrity.") from exc
    pages = [p.replace("\0", "").strip() for p in pages]
    if not any(pages):
        raise HTTPException(422, "No text found. Scans need Tesseract and a matching language pack.")
    if len(pages) > MAX_PAGES:
        raise HTTPException(413, "Split the material into smaller files.")
    return pages


def insert(db, owner, filename, raw, subject, pages, created=None):
    name = Path(filename.replace("\\", "/")).name.strip()[:220]
    kind = name.rsplit(".", 1)[-1].lower()
    subject = subject.strip()[:60] or "General"
    db.run("INSERT INTO subjects VALUES (?,?,?) ON CONFLICT(owner,title) DO NOTHING", uid(), owner, subject)
    sub = db.one("SELECT id FROM subjects WHERE owner=? AND title=?", owner, subject)["id"]
    doc = uid()
    db.run("""INSERT INTO documents(id,owner,subject_id,name,kind,size,pages,content,created)
              VALUES (?,?,?,?,?,?,?,?,?)""", doc, owner, sub, name, kind, len(raw), len(pages), raw, created or now())
    for n, page in enumerate(pages, 1):
        # Keep sentence boundaries when possible. Never span different PDF pages.
        body = re.sub(r"(?<=\w)-\n(?=[a-z])", "", page)
        pieces = re.split(r"(?<=[.!?।。！？])\s+|\n{2,}", body)
        chunks, buf = [], ""
        for piece in pieces:
            for part in split_text(piece, 1050):
                if len(buf) + len(part) > 1100 and buf:
                    chunks.append(buf)
                    buf = ""
                buf = (buf + " " + part).strip()
        if buf:
            chunks.append(buf)
        for seq, part in enumerate(chunks):
            db.run("INSERT INTO chunks VALUES (?,?,?,?,?)", uid(), doc, n, seq, part)
    return doc


DOCS = """SELECT d.id,d.name,d.kind,d.pages,d.size,d.created,d.indexed,s.title AS subject
          FROM documents d JOIN subjects s ON d.subject_id=s.id WHERE d.owner=?"""


def owned(db, owner, doc):
    row = db.one(DOCS + " AND d.id=?", owner, doc)
    if not row:
        raise HTTPException(404, "Document not found.")
    return row


def passages(owner, docs):
    with connect() as db:
        ids = list(dict.fromkeys(docs))
        clause = ""
        if ids:
            clause = " AND d.id IN (" + ",".join("?" * len(ids)) + ")"
        rows = db.all("""SELECT c.*,d.name,d.indexed,d.kind FROM chunks c
                       JOIN documents d ON d.id=c.doc WHERE d.owner=?""" + clause +
                      " ORDER BY d.created DESC,c.page,c.seq", owner, *ids)
    if ids and {r["doc"] for r in rows} != set(ids):
        raise HTTPException(404, "A selected document is unavailable.")
    if not rows:
        raise HTTPException(422, "Upload a document first.")
    return rows
