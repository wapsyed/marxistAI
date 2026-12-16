"""Read-side helpers: full-text search, statistics and RAG chunk export."""

from __future__ import annotations

import json
import re
import sqlite3
from pathlib import Path

from .config import DATA_DIR, DB_PATH, EXPORT_DIR, RAW_DIR

_TOKEN_RE = re.compile(r"[\w\u00C0-\u024F]+", re.UNICODE)


def make_fts_query(user_query: str, *, raw: bool = False, any_term: bool = False) -> str:
    """Turn a plain user query into a safe FTS5 MATCH expression."""
    if raw:
        return user_query
    terms = _TOKEN_RE.findall(user_query)
    if not terms:
        return ""
    op = " OR " if any_term else " AND "
    return op.join(f'"{t}"*' for t in terms)


def search_documents(
    conn: sqlite3.Connection,
    user_query: str,
    *,
    lang: str | None = None,
    author: str | None = None,
    limit: int = 10,
    raw: bool = False,
    any_term: bool = False,
) -> list[dict]:
    match = make_fts_query(user_query, raw=raw, any_term=any_term)
    if not match:
        return []
    sql = """
        SELECT d.id, d.url, d.title, d.heading, d.author, d.lang, d.collection,
               d.year, d.word_count,
               bm25(documents_fts, 5.0, 3.0, 1.0) AS rank,
               snippet(documents_fts, 2, '«', '»', '…', 28) AS snip
        FROM documents_fts
        JOIN documents d ON d.id = documents_fts.rowid
        WHERE documents_fts MATCH ?
    """
    params: list = [match]
    if lang:
        sql += " AND d.lang = ?"
        params.append(lang)
    if author:
        sql += " AND d.author = ?"
        params.append(author)
    sql += " ORDER BY rank LIMIT ?"
    params.append(limit)
    try:
        rows = conn.execute(sql, params).fetchall()
    except sqlite3.OperationalError as exc:
        raise ValueError(f"Invalid search query: {exc}") from exc
    return [dict(r) for r in rows]


def _dir_size(path: Path) -> int:
    total = 0
    if path.exists():
        for p in path.rglob("*"):
            if p.is_file():
                total += p.stat().st_size
    return total


def _human(n: float) -> str:
    for unit in ("B", "KB", "MB", "GB", "TB"):
        if abs(n) < 1024 or unit == "TB":
            return f"{n:.1f} {unit}"
        n /= 1024
    return f"{n:.1f} TB"


def database_stats(conn: sqlite3.Connection, db_path: Path = DB_PATH) -> dict:
    pages = dict(conn.execute("SELECT status, COUNT(*) FROM pages GROUP BY status").fetchall())
    docs = conn.execute("SELECT COUNT(*) FROM documents").fetchone()[0]
    chunks = conn.execute("SELECT COUNT(*) FROM chunks").fetchone()[0]
    words = conn.execute("SELECT COALESCE(SUM(word_count), 0) FROM documents").fetchone()[0]
    by_lang = {
        r["lang"]: {"documents": r["n"], "words": r["words"]}
        for r in conn.execute(
            "SELECT lang, COUNT(*) AS n, SUM(word_count) AS words FROM documents GROUP BY lang"
        )
    }
    by_author = {
        r["author"]: {"documents": r["n"], "words": r["words"]}
        for r in conn.execute(
            "SELECT author, COUNT(*) AS n, SUM(word_count) AS words FROM documents GROUP BY author ORDER BY n DESC"
        )
    }
    by_collection = {
        r["collection"]: {"documents": r["n"], "words": r["words"]}
        for r in conn.execute(
            "SELECT collection, COUNT(*) AS n, SUM(word_count) AS words FROM documents GROUP BY collection"
        )
    }
    years = conn.execute("SELECT MIN(year) AS y0, MAX(year) AS y1 FROM documents").fetchone()
    return {
        "pages": pages,
        "documents": docs,
        "chunks": chunks,
        "words": words,
        "by_lang": by_lang,
        "by_author": by_author,
        "by_collection": by_collection,
        "year_min": years["y0"],
        "year_max": years["y1"],
        "db_path": str(db_path),
        "db_size": _human(_dir_size(db_path.parent)) if db_path.exists() else "0 B",
        "raw_size": _human(_dir_size(RAW_DIR)),
    }


def export_chunks_jsonl(
    conn: sqlite3.Connection,
    out_path: Path | None = None,
    *,
    lang: str | None = None,
    author: str | None = None,
) -> tuple[Path, int]:
    """Write RAG-ready chunks as JSON Lines (one JSON object per chunk)."""
    out_path = out_path or (EXPORT_DIR / "chunks.jsonl")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    sql = """
        SELECT c.id AS chunk_id, c.document_id, c.seq, c.text, c.char_start,
               c.char_end, c.token_estimate,
               d.title, d.heading, d.author, d.lang, d.collection, d.year, d.url
        FROM chunks c
        JOIN documents d ON d.id = c.document_id
        WHERE 1=1
    """
    params: list = []
    if lang:
        sql += " AND d.lang = ?"
        params.append(lang)
    if author:
        sql += " AND d.author = ?"
        params.append(author)
    sql += " ORDER BY d.id, c.seq"
    count = 0
    with out_path.open("w", encoding="utf-8", newline="\n") as fh:
        for row in conn.execute(sql, params):
            fh.write(json.dumps(dict(row), ensure_ascii=False) + "\n")
            count += 1
    return out_path, count
