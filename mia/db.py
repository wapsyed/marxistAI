"""SQLite schema and persistence helpers (FTS5 full-text + chunk tables)."""

from __future__ import annotations

import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Iterable

from .chunking import Chunk

SCHEMA = """
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS meta (
    key TEXT PRIMARY KEY,
    value TEXT
);

-- Crawl queue / fetched-page ledger (one row per URL).
CREATE TABLE IF NOT EXISTS pages (
    url TEXT PRIMARY KEY,
    lang TEXT NOT NULL,
    collection TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'queued',   -- queued | done | error
    http_status INTEGER,
    fetched_at TEXT,
    raw_path TEXT,
    content_hash TEXT,
    word_count INTEGER,
    link_density REAL,
    kind TEXT,                               -- content | index | error
    doc_id INTEGER,
    error TEXT,
    attempts INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_pages_status ON pages(status, url);

CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY,
    url TEXT NOT NULL UNIQUE,
    lang TEXT NOT NULL,
    collection TEXT NOT NULL,
    author TEXT NOT NULL,
    title TEXT NOT NULL,
    heading TEXT NOT NULL DEFAULT '',
    year INTEGER,
    source_info TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL,
    word_count INTEGER NOT NULL,
    content_hash TEXT NOT NULL,
    raw_path TEXT,
    fetched_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_docs_lang ON documents(lang);
CREATE INDEX IF NOT EXISTS idx_docs_author ON documents(author);
CREATE INDEX IF NOT EXISTS idx_docs_collection ON documents(collection);
CREATE INDEX IF NOT EXISTS idx_docs_hash ON documents(content_hash);
CREATE INDEX IF NOT EXISTS idx_docs_year ON documents(year);

-- External-content FTS5 index over documents (diacritics folded, so
-- "revolucao" matches "revolução" and "revolución").
CREATE VIRTUAL TABLE IF NOT EXISTS documents_fts USING fts5(
    title,
    heading,
    body,
    content='documents',
    content_rowid='id',
    tokenize="unicode61 remove_diacritics 2"
);

CREATE TRIGGER IF NOT EXISTS documents_ai AFTER INSERT ON documents BEGIN
    INSERT INTO documents_fts(rowid, title, heading, body)
    VALUES (new.id, new.title, new.heading, new.body);
END;

CREATE TRIGGER IF NOT EXISTS documents_ad AFTER DELETE ON documents BEGIN
    INSERT INTO documents_fts(documents_fts, rowid, title, heading, body)
    VALUES ('delete', old.id, old.title, old.heading, old.body);
END;

CREATE TRIGGER IF NOT EXISTS documents_au AFTER UPDATE ON documents BEGIN
    INSERT INTO documents_fts(documents_fts, rowid, title, heading, body)
    VALUES ('delete', old.id, old.title, old.heading, old.body);
    INSERT INTO documents_fts(rowid, title, heading, body)
    VALUES (new.id, new.title, new.heading, new.body);
END;

-- RAG-ready chunks (exportable to JSONL for embedding pipelines).
CREATE TABLE IF NOT EXISTS chunks (
    id INTEGER PRIMARY KEY,
    document_id INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    seq INTEGER NOT NULL,
    text TEXT NOT NULL,
    char_start INTEGER,
    char_end INTEGER,
    token_estimate INTEGER,
    UNIQUE(document_id, seq)
);
CREATE INDEX IF NOT EXISTS idx_chunks_doc ON chunks(document_id);
"""


def utcnow() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def connect(db_path: Path) -> sqlite3.Connection:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(db_path, timeout=30)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode = WAL")
    conn.execute("PRAGMA synchronous = NORMAL")
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db(conn: sqlite3.Connection) -> None:
    conn.executescript(SCHEMA)
    conn.execute(
        "INSERT INTO meta(key, value) VALUES ('schema_version', '1') "
        "ON CONFLICT(key) DO NOTHING"
    )
    conn.commit()


def enqueue(conn: sqlite3.Connection, url: str, lang: str, collection: str) -> bool:
    cur = conn.execute(
        "INSERT OR IGNORE INTO pages(url, lang, collection, status) VALUES (?, ?, ?, 'queued')",
        (url, lang, collection),
    )
    return cur.rowcount > 0


def next_queued(conn: sqlite3.Connection) -> sqlite3.Row | None:
    return conn.execute(
        "SELECT * FROM pages WHERE status = 'queued' ORDER BY rowid LIMIT 1"
    ).fetchone()


def mark_page_done(
    conn: sqlite3.Connection,
    url: str,
    *,
    http_status: int,
    raw_path: str | None,
    content_hash: str,
    word_count: int,
    link_density: float,
    kind: str,
    doc_id: int | None,
) -> None:
    conn.execute(
        """
        UPDATE pages
        SET status = 'done', http_status = ?, fetched_at = ?, raw_path = ?,
            content_hash = ?, word_count = ?, link_density = ?, kind = ?,
            doc_id = ?, error = NULL, attempts = attempts + 1
        WHERE url = ?
        """,
        (http_status, utcnow(), raw_path, content_hash, word_count,
         link_density, kind, doc_id, url),
    )


def mark_page_error(conn: sqlite3.Connection, url: str, error: str, http_status: int | None = None) -> None:
    conn.execute(
        """
        UPDATE pages
        SET status = 'error', fetched_at = ?, error = ?, http_status = ?,
            kind = 'error', attempts = attempts + 1
        WHERE url = ?
        """,
        (utcnow(), error[:500], http_status, url),
    )


def requeue_errors(conn: sqlite3.Connection) -> int:
    cur = conn.execute("UPDATE pages SET status = 'queued', error = NULL WHERE status = 'error'")
    return cur.rowcount


def upsert_document(
    conn: sqlite3.Connection,
    *,
    url: str,
    lang: str,
    collection: str,
    author: str,
    title: str,
    heading: str,
    year: int | None,
    source_info: str,
    body: str,
    word_count: int,
    content_hash: str,
    raw_path: str | None,
    chunks: Iterable[Chunk],
) -> int:
    """Insert or replace a document, its chunks, and return the document id."""
    existing = conn.execute("SELECT id FROM documents WHERE url = ?", (url,)).fetchone()
    if existing:
        doc_id = existing["id"]
        conn.execute(
            """
            UPDATE documents
            SET lang = ?, collection = ?, author = ?, title = ?, heading = ?,
                year = ?, source_info = ?, body = ?, word_count = ?,
                content_hash = ?, raw_path = ?, fetched_at = ?
            WHERE id = ?
            """,
            (lang, collection, author, title, heading, year, source_info, body,
             word_count, content_hash, raw_path, utcnow(), doc_id),
        )
        conn.execute("DELETE FROM chunks WHERE document_id = ?", (doc_id,))
    else:
        cur = conn.execute(
            """
            INSERT INTO documents(url, lang, collection, author, title, heading,
                year, source_info, body, word_count, content_hash, raw_path, fetched_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (url, lang, collection, author, title, heading, year, source_info,
             body, word_count, content_hash, raw_path, utcnow()),
        )
        doc_id = int(cur.lastrowid)

    conn.executemany(
        """
        INSERT INTO chunks(document_id, seq, text, char_start, char_end, token_estimate)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        [(doc_id, c.seq, c.text, c.char_start, c.char_end, c.token_estimate) for c in chunks],
    )
    return doc_id
