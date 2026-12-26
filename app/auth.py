import hashlib
import hmac
import os
import secrets
import time
import re
import jwt
from fastapi import HTTPException, Request, Response
from .db import DATA, connect, uid, now

COOKIE = "citebodh_session"
TTL = 7 * 86400
LANGUAGES = ("Source language", "English", "Hindi", "Spanish", "French", "German", "Marathi", "Bengali")


def load_secret():
    if os.getenv("JWT_SECRET"):
        key = os.environ["JWT_SECRET"]
        if len(key) < 32:
            raise RuntimeError("Use at least 32 characters for JWT_SECRET.")
        return key
    path = DATA / ".session-key"
    if not path.exists():
        with open(os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), "w") as f:
            f.write(secrets.token_hex(32))
    return path.read_text().strip()


KEY = load_secret()


def password_hash(password, salt=None):
    salt = salt or secrets.token_hex(16)
    digest = hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt), n=2**15, r=8, p=3,
                            maxmem=64 * 1024**2)
    return salt + "." + digest.hex()


def register_user(db, name, email, password):
    email = email.strip().lower()
    if not name.strip() or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        raise HTTPException(422, "Enter your name and a valid email address.")
    user = uid()
    row = db.one("INSERT INTO users VALUES (?,?,?,?,?,?,?) ON CONFLICT(email) DO NOTHING RETURNING id",
                 user, name.strip(), email, password_hash(password), LANGUAGES[0], 0, now())
    if not row:
        raise HTTPException(409, "This email already has an account. Sign in to continue.")
    return user


def login_user(db, email, password):
    row = db.one("SELECT id,password FROM users WHERE email=?", email.strip().lower())
    expected = row["password"] if row else "0" * 32 + "."
    if not hmac.compare_digest(expected, password_hash(password, expected.split(".")[0])):
        raise HTTPException(401, "Email or password is incorrect.")
    return row["id"]


def session(db, user, response: Response):
    sid, expiry = uid(), int(time.time()) + TTL
    db.run("DELETE FROM sessions WHERE expires<=?", int(time.time()))
    db.run("INSERT INTO sessions VALUES (?,?,?)", sid, user, expiry)
    token = jwt.encode({"sub": user, "jti": sid, "exp": expiry}, KEY, algorithm="HS256")
    response.set_cookie(COOKIE, token, max_age=TTL, httponly=True, samesite="strict",
                        secure=os.getenv("COOKIE_SECURE") == "1")
    return {"ok": True}


def current(request: Request):
    try:
        token = jwt.decode(request.cookies.get(COOKIE, ""), KEY, algorithms=["HS256"],
                           options={"require": ["exp", "sub", "jti"]})
        with connect() as db:
            if db.one("SELECT id FROM sessions WHERE id=? AND owner=? AND expires>?",
                      token["jti"], token["sub"], int(time.time())):
                request.state.sid = token["jti"]
                return token["sub"]
    except jwt.InvalidTokenError:
        pass
    raise HTTPException(401, "Sign in to access this workspace.")
