"""SQLite reader for the separately provisioned, reviewed player database."""
import hashlib
import json
import sqlite3
import time
from contextlib import closing
from pathlib import Path

ROOT = Path("private/evergreen")
EXPECTED = {
    "departments": 24, "employees": 642, "transactions": 300000,
    "confirmations": 300000, "adjustments": 30000, "events": 369313,
    "evidence": 16, "reports": 5,
}
MAX_BYTES = 1_000_000
FUNCTIONS = set("""
abs avg cast char coalesce count date datetime dense_rank first_value group_concat
hex ifnull iif instr julianday lag last_value lead length like lower ltrim max min
nullif printf rank replace round row_number rtrim strftime substr substring sum
time total trim typeof unixepoch upper
""".split())


def quote(name):
    return '"' + name.replace('"', '""') + '"'


def connect(path):
    db = sqlite3.connect(path.resolve().as_uri()+"?mode=ro&immutable=1", uri=True, timeout=1)
    db.execute("PRAGMA query_only=ON")
    db.execute("PRAGMA trusted_schema=OFF")
    db.execute("PRAGMA temp_store=FILE")
    return db


def inspect(path):
    with closing(connect(path)) as db:
        if db.execute("PRAGMA quick_check").fetchall() != [("ok",)]:
            raise ValueError("SQLite integrity failure")
        if db.execute("PRAGMA foreign_key_check").fetchone():
            raise ValueError("Invalid foreign keys")
        result = {}
        for schema, name, kind, *_ in db.execute("PRAGMA table_list"):
            if schema != "main" or name.startswith("sqlite_"):
                continue
            if kind != "table":
                raise ValueError(f"Review non-table object {name}")
            columns = db.execute("SELECT name,type,pk FROM pragma_table_info(?)", (name,)).fetchall()
            result[name] = {"count":db.execute("SELECT count(*) FROM "+quote(name)).fetchone()[0],
                            "columns":[dict(name=n,type=t,pk=k) for n,t,k in columns]}
    return result


def validate(schema, mapping):
    if set(mapping)!=set(EXPECTED) or set(mapping.values())!=set(schema):
        raise ValueError("Review the eight player table mappings")
    if any(schema[mapping[k]]["count"]!=count for k,count in EXPECTED.items()):
        raise ValueError("Unexpected table counts")
    if sum(v["count"] for v in schema.values())!=1_000_000:
        raise ValueError("Expected one million rows")


def load_reviewed():
    path = ROOT/"evergreen.sqlite"
    manifest = json.loads((ROOT/"reviewed.json").read_text())
    with path.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest()!=manifest["sha256"]:
            raise ValueError("Database changed")
    schema = inspect(path)
    validate(schema, manifest["mapping"])
    return Reader(path, schema)


class Reader:
    def __init__(self,path,schema):
        self.path = path
        self.schema = schema

    def preview(self,name,page,size):
        if name not in self.schema:
            raise ValueError("Unknown table")
        pk = sorted((c["pk"],c["name"]) for c in self.schema[name]["columns"] if c["pk"])
        order = ",".join(quote(n) for _,n in pk) or "rowid"
        return self.query("SELECT * FROM "+quote(name)+" ORDER BY "+order,page,size)

    def query(self,sql,page=0,size=50,timeout=3,required=()):
        if not (1<=size<=200 and 0<=page<1000000 and 0<len(sql)<=16000):
            raise ValueError("Invalid query or page")
        reads=set()
        def authorize(action, table, column, database, source):
            if action in (sqlite3.SQLITE_SELECT,sqlite3.SQLITE_RECURSIVE):
                return sqlite3.SQLITE_OK
            if action==sqlite3.SQLITE_READ and table in self.schema and database in ("main",None):
                reads.add(table)
                return sqlite3.SQLITE_OK
            if action==sqlite3.SQLITE_FUNCTION and column.lower() in FUNCTIONS:
                return sqlite3.SQLITE_OK
            return sqlite3.SQLITE_DENY

        start = time.monotonic()
        with closing(connect(self.path)) as db:
            db.setlimit(sqlite3.SQLITE_LIMIT_LENGTH, 262144)
            db.setlimit(sqlite3.SQLITE_LIMIT_COLUMN, 80)
            db.setlimit(sqlite3.SQLITE_LIMIT_EXPR_DEPTH, 60)
            db.setlimit(sqlite3.SQLITE_LIMIT_ATTACHED, 0)
            db.setlimit(sqlite3.SQLITE_LIMIT_VDBE_OP, 50000)
            db.set_authorizer(authorize)
            db.set_progress_handler(lambda: int(time.monotonic()-start>timeout), 500)
            stmt = sql.strip().removesuffix(";")
            cursor = db.execute("SELECT * FROM (\n"+stmt+"\n) LIMIT ? OFFSET ?",(size+1,page*size))
            if not set(required)<=reads:
                raise ValueError("Missing data sources")
            columns = [d[0] for d in cursor.description]
            rows = []
            budget = MAX_BYTES
            for row in cursor:
                if len(rows)==size:
                    break
                values = [f"[{len(v)} bytes]" if isinstance(v,bytes) else
                          str(v) if isinstance(v,int) and abs(v)>2**53-1 else v for v in row]
                budget -= len(json.dumps(values,allow_nan=False))
                if budget<0:
                    raise ValueError("Select fewer rows or columns")
                rows.append(values)
            else:
                return dict(columns=columns,rows=rows,more=False,ms=round((time.monotonic()-start)*1000))
            return dict(columns=columns,rows=rows,more=True,ms=round((time.monotonic()-start)*1000))
