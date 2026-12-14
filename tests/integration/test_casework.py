"""Checks against the verified local case. Never publish the private fixtures."""
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete
from sqlalchemy.orm import Session
from apps.api.db import engine,Progress,User
from apps.api.investigation import ROOT
from apps.api.main import app

pytestmark=pytest.mark.skipif(not (ROOT/"reviewed.json").is_file(), reason="requires the private case mount")


def test_real_workspace():
    clients=[TestClient(app,headers={"X-Detective":"1"}) for _ in range(2)]
    one,two=clients
    ids=[]
    try:
        for client in clients:
            email=f"{uuid4()}@example.org"
            assert client.post("/api/v1/auth/register",json=dict(email=email,password=uuid4().hex)).status_code==201
            ids.append(email)
        paths=["/api/v1/investigation/"+mode for mode in ("guided","open")]
        guided,opened=paths
        for path in paths:
            state=one.get(path).json()
            assert ("question" in state)==(path==guided)
            assert "rubric" not in state
        assert one.put(opened,json={"notes":"private"}).is_success
        assert one.get(opened).json()["workspace"]["notes"]=="private"
        assert one.get(guided).json()["workspace"]==two.get(opened).json()["workspace"]=={}
        for path in paths:
            assert one.post(path+"/finding",json=dict(level=2,rows="",interpretation="",reasoning="unsupported answer",evidence=[])).status_code==409
        schema=one.get("/api/v1/sql/schema").json()
        assert len(schema)==8 and sum(table["count"] for table in schema.values())==1000000
        assert one.get("/api/v1/sql/preview/transactions?page=1&size=10").json()["rows"][0][0]==11
        assert one.get("/api/v1/sql/preview/players").status_code==400
        assert one.post("/api/v1/sql/execute",json={"sql":"select * from sqlite_schema"}).status_code==400
        assert one.get("/api/v1/sql/preview/documents").json()["more"] is False
    finally:
        with Session(engine) as db:
            db.execute(delete(Progress).where(Progress.player.in_(db.query(User.id).filter(User.email.in_(ids)).statement)))
            db.execute(delete(User).where(User.email.in_(ids)))
            db.commit()
