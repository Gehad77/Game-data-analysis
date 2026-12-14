import sqlite3
from contextlib import closing
import pytest
from apps.api.investigation import Reader, inspect, validate


@pytest.fixture()
def reader(tmp_path):
    path = tmp_path/"unit.sqlite"
    with closing(sqlite3.connect(path)) as db:
        db.executescript("""
        CREATE TABLE sample(id INTEGER PRIMARY KEY, cents INTEGER);
        INSERT INTO sample VALUES(1,123),(2,234),(3,345);
        CREATE TABLE excluded(value TEXT);
        """)
    tables=inspect(path)
    with pytest.raises(ValueError):
        validate(tables,{})
    return Reader(path,{"sample":tables["sample"]})


def test_pagination_and_aggregates(reader):
    assert reader.preview("sample",0,2)["more"]
    assert reader.preview("sample",1,2)["rows"]==[[3,345]]
    assert not reader.preview("sample",1,2)["more"]
    assert reader.query("SELECT count(*),sum(cents) FROM sample")["rows"]==[[3,702]]
    assert reader.query("WITH t AS (SELECT cents FROM sample) SELECT sum(cents) OVER () FROM t")["rows"]==[[702]]*3
    with pytest.raises(ValueError):
        reader.query("SELECT 1",size=201)
    with pytest.raises(sqlite3.OperationalError,match="interrupted"):
        reader.query("WITH RECURSIVE t(x) AS (VALUES(1) UNION ALL SELECT x+1 FROM t) SELECT sum(x) FROM t", timeout=.01)


@pytest.mark.parametrize("sql",["DELETE FROM sample","SELECT * FROM excluded","SELECT * FROM sqlite_master",
                                "SELECT * FROM sample; SELECT 1","PRAGMA database_list","SELECT randomblob(1)"])
def test_read_only(reader,sql):
    with pytest.raises(sqlite3.Error):
        reader.query(sql)
