import duckdb
from .config import DATA, FILES
from contextlib import contextmanager
import math
from datetime import date, datetime

@contextmanager
def connection():
    con = duckdb.connect(':memory:', config={'threads': 1, 'memory_limit': '200MB'})
    try:
        for name in FILES:
            path = DATA / (name + '.parquet')
            if path.is_file():
                con.execute(f"CREATE VIEW {name} AS SELECT * FROM read_parquet('{str(path).replace(chr(39), chr(39)*2)}')")
        yield con
    finally:
        con.close()

def clean(v):
    if isinstance(v, float) and not math.isfinite(v): return None
    if isinstance(v, (date, datetime)): return v.isoformat()
    return v

def query(sql, params=()):
    with connection() as con:
        cur = con.execute(sql, list(params))
        cols = [c[0] for c in cur.description]
        return [dict(zip(cols, map(clean, row))) for row in cur.fetchall()]
