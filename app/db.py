"""One SQL schema for the local and server editions. All ids are opaque."""
import os
import sqlite3
import secrets
from contextlib import contextmanager
from pathlib import Path
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parents[1]
DATA = Path(os.getenv("CITEBODH_DATA", ROOT / "data"))
DATA.mkdir(mode=0o700, parents=True, exist_ok=True)
URL = os.getenv("DATABASE_URL", "")


def uid():
    return secrets.token_hex(16)


def now():
    return datetime.now(timezone.utc).isoformat(timespec="microseconds")


SCHEMA = """
CREATE TABLE IF NOT EXISTS users(
 id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE, password TEXT,
 language TEXT NOT NULL, demo INTEGER NOT NULL, created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(
 id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES users ON DELETE CASCADE, expires BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS subjects(
 id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES users ON DELETE CASCADE,
 title TEXT NOT NULL, UNIQUE(owner,title));
CREATE TABLE IF NOT EXISTS documents(
 id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES users ON DELETE CASCADE,
 subject_id TEXT NOT NULL REFERENCES subjects ON DELETE CASCADE,
 name TEXT NOT NULL, kind TEXT NOT NULL, size INTEGER NOT NULL, pages INTEGER NOT NULL,
 content BYTEA NOT NULL, created TEXT NOT NULL, indexed INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS docs_owner ON documents(owner,created);
CREATE TABLE IF NOT EXISTS chunks(
 id TEXT PRIMARY KEY, doc TEXT NOT NULL REFERENCES documents ON DELETE CASCADE,
 page INTEGER NOT NULL, seq INTEGER NOT NULL, body TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS chunks_doc ON chunks(doc,page,seq);
CREATE TABLE IF NOT EXISTS conversations(
 id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES users ON DELETE CASCADE,
 title TEXT NOT NULL, scope TEXT NOT NULL, updated TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS messages(
 id TEXT PRIMARY KEY, thread TEXT NOT NULL REFERENCES conversations ON DELETE CASCADE,
 role TEXT NOT NULL, body TEXT NOT NULL, engine TEXT NOT NULL, created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS citations(
 message TEXT NOT NULL REFERENCES messages ON DELETE CASCADE,
 doc TEXT NOT NULL REFERENCES documents ON DELETE CASCADE, pos INTEGER NOT NULL,
 page INTEGER NOT NULL, quote TEXT NOT NULL, PRIMARY KEY(message,pos));
CREATE TABLE IF NOT EXISTS materials(
 id TEXT PRIMARY KEY, doc TEXT NOT NULL REFERENCES documents ON DELETE CASCADE,
 kind TEXT NOT NULL, title TEXT NOT NULL, payload TEXT NOT NULL, created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS results(
 id TEXT PRIMARY KEY, material TEXT NOT NULL REFERENCES materials ON DELETE CASCADE,
 score INTEGER NOT NULL, total INTEGER NOT NULL, choices TEXT NOT NULL, created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS reviews(
 material TEXT REFERENCES materials ON DELETE CASCADE, pos INTEGER NOT NULL, known INTEGER NOT NULL,
 updated TEXT NOT NULL, PRIMARY KEY(material,pos));
CREATE TABLE IF NOT EXISTS activity(
 id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES users ON DELETE CASCADE,
 action TEXT NOT NULL, created TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS activity_owner ON activity(owner,created);
"""


class Database:
    def __init__(self):
        if URL:
            import psycopg
            from psycopg.rows import dict_row
            self.conn = psycopg.connect(URL, row_factory=dict_row)
        else:
            self.conn = sqlite3.connect(DATA / "citebodh.sqlite", timeout=30)
            self.conn.row_factory = sqlite3.Row
            self.conn.execute("PRAGMA foreign_keys=ON")

    def run(self, sql, *params):
        return self.conn.execute(sql.replace("?", "%s") if URL else sql, params)

    def all(self, sql, *params):
        return [dict(r) for r in self.run(sql, *params).fetchall()]

    def one(self, sql, *params):
        row = self.run(sql, *params).fetchone()
        return dict(row) if row else None

    def event(self, owner, action, when=None):
        self.run("INSERT INTO activity VALUES (?,?,?,?)", uid(), owner, action, when or now())


@contextmanager
def connect():
    db = Database()
    try:
        yield db
        db.conn.commit()
    except Exception:
        db.conn.rollback()
        raise
    finally:
        db.conn.close()


def initialize():
    with connect() as db:
        if not URL:
            db.run("PRAGMA journal_mode=WAL")
        for sql in SCHEMA.split(";"):
            if sql.strip():
                db.run(sql)
