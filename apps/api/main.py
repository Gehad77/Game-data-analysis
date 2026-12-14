import hashlib
import sqlite3
from functools import lru_cache
import json
import os
import secrets
import time
from pathlib import Path

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import FastAPI, Depends, HTTPException, Request, Response
from fastapi.responses import JSONResponse
from pydantic import BaseModel, EmailStr, Field
from redis import Redis
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .investigation import load_reviewed
from . import casework as work
from .db import engine, Progress, Token, User

app = FastAPI(title="Data Detective", version="1.0")
auth = "/api/v1/auth"
case = json.loads(Path("cases/case-001/public/summary.json").read_text())
cache = Redis(port=56379)
passwords = PasswordHasher()
dummy = passwords.hash(secrets.token_hex())
secure = os.getenv("SECURE_COOKIE", "false") == "true"


class Address(BaseModel):
    email: EmailStr


class Credentials(Address):
    password: str = Field(min_length=10, max_length=128)


class Reset(BaseModel):
    token: str = Field(min_length=32, max_length=100)
    password: str = Field(min_length=10, max_length=128)


def database():
    with Session(engine) as session:
        yield session


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def issue(db, player, purpose, seconds):
    raw = secrets.token_urlsafe(32)
    db.add(Token(digest=digest(raw), player=player, purpose=purpose,
                 expires=int(time.time()) + seconds))
    return raw


@app.middleware("http")
async def protect(request: Request, call_next):
    if request.method != "GET" and request.headers.get("x-detective") != "1":
        return JSONResponse({"detail": "Missing request header"}, 403)
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-store"
    return response


def throttle(email):
    key = "attempts:" + digest(email)
    count, _ = cache.pipeline().incr(key).expire(key, 300, nx=True).execute()
    if count > 12:
        raise HTTPException(429, "Try again in five minutes.")


def current(request: Request, db: Session = Depends(database)):
    token = db.get(Token, digest(request.cookies.get("session", "")))
    if not token or token.purpose != "session" or token.expires <= time.time():
        raise HTTPException(401, "Sign in to continue.")
    return db.get(User, token.player)


def signed_in(db, user, response):
    raw = issue(db, user.id, "session", 86400)
    db.commit()
    response.set_cookie("session", raw, max_age=86400, httponly=True,
                        secure=secure, samesite="strict")
    return {"email": user.email}


@app.post(auth + "/register", status_code=201)
def register(body: Credentials, response: Response, db: Session = Depends(database)):
    email = body.email.lower()
    throttle(email)
    user = User(email=email, password_hash=passwords.hash(body.password))
    db.add(user)
    try:
        db.flush()
    except IntegrityError:
        raise HTTPException(409, "Account already registered.")
    db.add(Progress(player=user.id, case_id=case["id"]))
    return signed_in(db, user, response)


@app.post(auth + "/login")
def login(body: Credentials, response: Response, db: Session = Depends(database)):
    email = body.email.lower()
    throttle(email)
    user = db.scalar(select(User).where(User.email == email))
    try:
        passwords.verify(user.password_hash if user else dummy, body.password)
    except VerifyMismatchError:
        raise HTTPException(401, "Invalid email or password.")
    return signed_in(db, user, response)


@app.get(auth + "/me")
def me(user: User = Depends(current), db: Session = Depends(database)):
    progress = db.get(Progress, (user.id, case["id"]))
    return {"email": user.email, "case": case, "completed": progress.completed}


@app.post(auth + "/logout")
def logout(request: Request, response: Response, db: Session = Depends(database)):
    db.execute(delete(Token).where(Token.digest == digest(request.cookies.get("session", ""))))
    db.commit()
    response.delete_cookie("session")
    return {"ok": True}


@app.post(auth + "/forgot")
def forgot(body: Address, db: Session = Depends(database)):
    email = body.email.lower()
    throttle(email)
    if secure:
        raise HTTPException(503, "Email provider required.")
    user = db.scalar(select(User).where(User.email == email))
    if user:
        raw = issue(db, user.id, "reset", 900)
        outbox = Path(".dev")
        outbox.mkdir(mode=0o700, exist_ok=True)
        with (outbox / (digest(email) + ".mail")).open("w") as mail:
            mail.write("/reset#" + raw)
        db.commit()
    return {"ok": True}


@app.post(auth + "/reset")
def reset(body: Reset, db: Session = Depends(database)):
    token = db.get(Token, digest(body.token), with_for_update=True)
    if not token or token.purpose != "reset" or token.expires <= time.time():
        raise HTTPException(400, "Invalid or expired reset link.")
    db.get(User, token.player).password_hash = passwords.hash(body.password)
    db.execute(delete(Token).where(Token.player == token.player))
    db.commit()
    return {"ok": True}


# Both modes use exactly the same player-only database, independent of progression.


@lru_cache(maxsize=1)
def case_reader():
    try:
        return load_reviewed()
    except (OSError, KeyError, ValueError, sqlite3.Error):
        raise HTTPException(503, "Verified Evergreen database unavailable")


class CaseQuery(BaseModel):
    sql: str = Field(min_length=1, max_length=16000)
    page: int = Field(default=0, ge=0, lt=1000000)
    size: int = Field(default=50, ge=1, le=200)


@app.get("/api/v1/sql/schema")
def case_schema(user: User = Depends(current)):
    return case_reader().schema


def run_case_query(user,operation):
    key = f"case-query:{user.id}"
    count,_ = cache.pipeline().incr(key).expire(key,60,nx=True).execute()
    if count>60:
        raise HTTPException(429,"Query rate exceeded")
    try:
        return operation(case_reader())
    except (sqlite3.Error, ValueError, MemoryError) as error:
        if str(error)=="interrupted":
            raise HTTPException(408,"Query timed out")
        raise HTTPException(400,"Check table names, query syntax and result size")


@app.get("/api/v1/sql/preview/{table}")
def preview(table:str, page:int=0, size:int=50, user:User=Depends(current)):
    return run_case_query(user,lambda reader: reader.preview(table,page,size))


@app.post("/api/v1/sql/execute")
def execute(body:CaseQuery, user:User=Depends(current)):
    return run_case_query(user,lambda reader: reader.query(body.sql,body.page,body.size))



@app.get("/api/v1/investigation/{mode}")
def investigation(mode: work.Mode,user: User=Depends(current),db:Session=Depends(database)):
    case_reader()
    record=work.session(db,user,mode)
    result=work.state(record)
    db.commit()
    return result


@app.put("/api/v1/investigation/{mode}")
def persist(mode: work.Mode,body:dict,user:User=Depends(current),db:Session=Depends(database)):
    payload=json.dumps(body,ensure_ascii=False,allow_nan=False)
    if len(payload.encode())>3_000_000:
        raise HTTPException(413,"Workspace too large")
    record=work.session(db,user,mode)
    record.workspace=payload
    db.commit()
    return {"saved":True}


@app.post("/api/v1/investigation/{mode}/finding")
def finding(mode:work.Mode,body:work.Finding,user:User=Depends(current),db:Session=Depends(database)):
    return work.submit(db,work.session(db,user,mode),body)


@app.post("/api/v1/investigation/{mode}/report")
def verdict(mode:work.Mode,body:work.Verdict,user:User=Depends(current),db:Session=Depends(database)):
    return work.grade(db,work.session(db,user,mode),body,
                      lambda sql:run_case_query(user,lambda reader:reader.query(sql,0,200,required=("transactions","confirmations","adjustments"))))


@app.get("/api/v1/archive")
def archive(user: User=Depends(current)):
    rows=case_reader().query("SELECT reference,event_date,source,body FROM documents ORDER BY event_date")["rows"]
    translations=work.private("translations")
    return [row+translations.get(row[0],row[2:]) for row in rows]
