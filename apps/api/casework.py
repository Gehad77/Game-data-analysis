"""Only public prompts cross the API. Never serialize the reviewed rubric."""
import csv
import io
import json
import re
import unicodedata
from typing import Literal

from fastapi import HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.dialects.postgresql import insert

from .db import Investigation
from .investigation import ROOT

Mode = Literal["guided","open"]


class Finding(BaseModel):
    level: int = Field(ge=1,le=9)
    rows: str = Field(max_length=32000)
    reasoning: str = Field(min_length=12,max_length=4000)
    interpretation: str = Field(max_length=32)
    evidence: list[str] = Field(max_length=16)


class Verdict(BaseModel):
    employee: int = Field(ge=1,le=642)
    loss: int = Field(ge=0,strict=True)
    departments: list[int] = Field(min_length=1,max_length=24)
    years: list[int] = Field(min_length=5,max_length=5,strict=True)
    dates: list[str] = Field(min_length=2,max_length=2)
    sql: str = Field(min_length=8,max_length=16000)
    python: str = Field(min_length=3,max_length=12000)
    python_output: str = Field(min_length=1,max_length=50000)
    evidence: list[str] = Field(min_length=1,max_length=16)
    alternatives: str = Field(min_length=20,max_length=5000)
    explanation: str = Field(min_length=30,max_length=5000)
    uncertainty: str = Field(min_length=15,max_length=5000)
    mechanism: Literal["established","unresolved"]
    beneficiary: str = Field(min_length=1,max_length=40)


def private(name):
    try:
        return json.loads((ROOT/(name+".json")).read_text())
    except (ValueError,OSError):
        raise HTTPException(503,"Case review unavailable")


def session(db,user,mode):
    db.execute(insert(Investigation).values(player=user.id,mode=mode).on_conflict_do_nothing())
    return db.get(Investigation,(user.id,mode),with_for_update=True)


def state(record):
    history=json.loads(record.submissions)
    result=dict(completed=record.completed, workspace=json.loads(record.workspace),
                last=history[-1]["result"] if history else None)
    if record.mode=="guided" and record.completed<10:
        result["question"]=private("questions")[record.completed]
    return result


def normalized(value):
    return "".join(str(unicodedata.decimal(c)) if c.isdecimal() else c
                   for c in str(value).strip().casefold()).replace("٬","")


def matches(rows,expected):
    def canonical(data):
        return sorted(tuple(normalized(v) for v in row) for row in data if row)
    try:
        return canonical(csv.reader(io.StringIO(rows.replace("،",",")),strict=True))==canonical(expected)
    except csv.Error:
        return False


def save(db,record,body,result):
    entries=json.loads(record.submissions)
    entries.append({"input":body.model_dump(),"result":result})
    record.submissions=json.dumps(entries[-25:],ensure_ascii=False)
    if result["accepted"]:
        record.completed=body.level if isinstance(body,Finding) else 10
    db.commit()
    return result


def submit(db,record,body):
    if record.mode!="guided" or record.completed+1!=body.level:
        raise HTTPException(409,"Question unavailable")
    rows,choice,evidence=private("rubric")["levels"][body.level-1]
    if body.level==5:
        rows=rows+[[str(year),amount] for year,amount in enumerate(private("rubric")["years"],2021)]
        rows=rows+[private("rubric")["dates"]]
    checks=dict(values=matches(body.rows,rows),reasoning=body.interpretation==choice and meaningful(body.reasoning),
                evidence=set(evidence)<=set(body.evidence) and (not evidence or len(body.evidence)<=len(evidence)+2))
    return save(db,record,body,dict(accepted=all(checks.values()),checks=checks))


def meaningful(text):
    return len(set(re.findall(r'[^\W\d_]+',text.lower())))>=3


def grade(db,record,body,query):
    if record.completed==10 or (record.mode=="guided" and record.completed!=9):
        raise HTTPException(409,"Complete the current question")
    rubric=private("rubric")
    refs=set(body.evidence)
    if len(refs)!=len(body.evidence) or not refs<=set(private("documents")):
        raise HTTPException(422,"Invalid document references")
    result=query(body.sql)
    supported={normalized(v) for row in result["rows"] for v in row}
    loss=rubric["loss"]
    amounts=15*(body.loss==loss)+sum(3 for x,y in zip(body.years,rubric["years"]) if x==y)
    scope=10*(sorted(body.departments)==sorted(rubric["departments"]))+10*(body.dates==rubric["dates"])
    linked=body.employee==rubric["person"] and normalized(body.beneficiary)==normalized(rubric["levels"][8][0][0][0])
    chain=10*linked+5*len(refs.intersection(rubric["chain"]))+5*bool(refs.intersection(rubric["findings"]))
    alternative=any(set(group)<=refs for group in rubric["alternatives"])
    limits=10*(alternative and meaningful(body.alternatives))+10*(body.mechanism=="unresolved" and meaningful(body.uncertainty))
    proof=str(loss) in supported or all(str(amount) in supported for amount in rubric["years"])
    python_numbers=set(re.findall(r"(?<![0-9])[0-9]+",normalized(body.python_output)))
    python_support=str(loss) in python_numbers or all(str(x) in python_numbers for x in rubric["years"])
    reproducible=proof and python_support and meaningful(body.explanation) and bool(body.python.strip())
    scores=[amounts,scope,chain,limits]
    return save(db,record,body,dict(accepted=scores==[30,20,30,20] and reproducible,
                                     scores=scores,score=sum(scores),supports=proof,python_support=python_support))
