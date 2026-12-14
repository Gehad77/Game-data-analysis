from uuid import uuid4
from fastapi.testclient import TestClient
from apps.api.main import app, digest, case
from sqlalchemy.orm import Session
from apps.api.db import User, engine, Progress
from sqlalchemy import select, delete
from pathlib import Path

base = "/api/v1/auth/"
headers = {"X-Detective": "1"}


def test_accounts():
    first, second = [TestClient(app, headers=headers) for _ in range(2)]
    accounts = [dict(email=f"{uuid4()}@example.org", password="test-pass-123") for _ in range(2)]
    a, b = accounts
    mail = Path(".dev", digest(a["email"]) + ".mail")
    try:
        assert TestClient(app).post(base+"register", json=a).status_code == 403
        assert first.get(base+"me").status_code == 401
        assert first.post(base+"register", json=a).status_code == 201
        assert second.post(base+"register", json=b).status_code == 201
        assert second.post(base+"register", json=a).status_code == 409
        with Session(engine) as db:
            player = db.scalar(select(User).where(User.email == a["email"]))
            assert player.password_hash != a["password"]
            db.get(Progress, (player.id, case["id"])).completed = 2
            db.commit()
        assert first.get(base+"me").json()["completed"] == 2
        assert second.get(base+"me").json()["completed"] == 0
        assert first.post(base+"forgot", json={"email":a["email"]}).is_success
        reset = dict(token=mail.read_text().split("#")[1], password="replacement-123")
        assert first.post(base+"reset", json=reset).is_success
        assert first.post(base+"reset", json=reset).status_code == 400
        assert first.get(base+"me").status_code == 401
        assert first.post(base+"login", json=a).status_code == 401
        a["password"] = reset["password"]
        assert first.post(base+"login", json=a).is_success
        assert first.post(base+"logout").is_success
        assert first.get(base+"me").status_code == 401
        assert second.get(base+"me").json()["email"] == b["email"]
    finally:
        mail.unlink(missing_ok=True)
        with Session(engine) as db:
            emails = [a["email"], b["email"]]
            db.execute(delete(Progress).where(Progress.player.in_(select(User.id).where(User.email.in_(emails)))))
            db.execute(delete(User).where(User.email.in_(emails)))
            db.commit()


def test_first_finding():
    client = TestClient(app, headers=headers)
    email = f"{uuid4()}@example.org"
    path = "/api/v1/cases/CASE_001"
    submit = "/api/v1/missions/CASE_001_01/submit"
    assert client.get(path).status_code == 401
    assert client.post(submit, json={}).status_code == 401
    try:
        client.post(base+"register", json={"email": email, "password": uuid4().hex})
        opening = client.get(path).json()
        assert set(opening) == {"scenes", "reports"}
        assert len(opening["scenes"]) == 6
        assert all(r-e == p for _, r, e, p in opening["reports"])
        total = sum(row[3] for row in opening["reports"])
        for value, reason in [(0, "independent"), (total, "proven")]:
            assert not client.post(submit, json={"profit":value, "interpretation":reason}).json()["accepted"]
        assert client.get(base+"me").json()["completed"] == 0
        for _ in range(2):
            assert client.post(submit, json={"profit":total, "interpretation":"independent"}).json()["accepted"]
        assert client.get(base+"me").json()["completed"] == 1
    finally:
        with Session(engine) as db:
            db.execute(delete(Progress).where(Progress.player.in_(select(User.id).where(User.email == email))))
            db.execute(delete(User).where(User.email == email))
            db.commit()
