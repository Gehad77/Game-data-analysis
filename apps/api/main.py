import hashlib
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


opening = json.loads(Path("cases/case-001/public/opening.json").read_text())


class Finding(BaseModel):
    profit: int = Field(ge=0, le=10**12)
    interpretation: str = Field(max_length=32)


@app.get("/api/v1/cases/CASE_001")
def briefing(user: User = Depends(current)):
    return opening


@app.post("/api/v1/missions/CASE_001_01/submit")
def submit_financial_review(body: Finding, user: User = Depends(current),
                            db: Session = Depends(database)):
    total = sum(row[3] for row in opening["reports"])
    if body.profit != total:
        return {"accepted": False, "feedback": "Check the reported profit for all five years in EGP."}
    if body.interpretation != "independent":
        return {"accepted": False, "feedback": "Consider what an annual summary can establish without underlying records."}
    progress = db.get(Progress, (user.id, case["id"]), with_for_update=True)
    progress.completed = max(progress.completed, 1)
    db.commit()
    return {"accepted": True, "feedback": "Finding saved. The annual totals balance, but the discrepancy remains unexplained."}


review = json.loads(Path("cases/case-001/public/review.json").read_text())


class Analysis(BaseModel):
    values: list[int] = Field(min_length=2, max_length=5)
    conclusion: str = Field(max_length=32)


def review_access(number, user, db, lock=False):
    if number not in (2, 3, 4):
        raise HTTPException(404, "Unknown mission")
    progress = db.get(Progress, (user.id, case["id"]), with_for_update=lock)
    if progress.completed < number-1:
        raise HTTPException(403, "Locked")
    return progress


@app.get("/api/v1/missions/CASE_001_0{number}")
def review_data(number: int, user: User = Depends(current), db: Session = Depends(database)):
    review_access(number, user, db)
    names = ["raw"] if number == 2 else ["ledger","bank"]
    return {name: review[name] for name in names}


@app.post("/api/v1/missions/CASE_001_0{number}/submit")
def review_submit(number: int, body: Analysis, user: User = Depends(current),
                  db: Session = Depends(database)):
    progress = review_access(number, user, db, True)
    raw = review["raw"]
    bank = {row["ref"]: row["confirmed"] for row in review["bank"]}
    gaps = [(int(row["posted"][:4]), row["amount"]-bank[row["ref"]]) for row in review["ledger"]]
    expected, interpretation = {
        2: ([len({r["ref"].strip().upper() for r in raw}), sum(not r["note"] for r in raw)], "retain"),
        3: ([sum(d != 0 for _,d in gaps), sum(d for _,d in gaps)], "verify"),
        4: ([sum(d for y,d in gaps if y == year) for year in range(2021,2026)], "earlier")
    }[number]
    if body.values != expected or body.conclusion != interpretation:
        return {"accepted":False}
    progress.completed = max(progress.completed, number)
    db.commit()
    return {"accepted":True}
