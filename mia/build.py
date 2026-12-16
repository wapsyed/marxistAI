"""Crawl + extract + load pipeline (resumable, rate-limited)."""

from __future__ import annotations

import hashlib
import logging
import time
from pathlib import Path

from .chunking import chunk_text
from .config import (
    DATA_DIR,
    DB_PATH,
    DEFAULT_DELAY,
    LOG_PATH,
    RAW_DIR,
    ROOT,
    SEEDS,
)
from .db import (
    connect,
    enqueue,
    init_db,
    mark_page_done,
    mark_page_error,
    next_queued,
    requeue_errors,
    upsert_document,
)
from .extract import decode_html, extract_page
from .fetch import Fetcher
from .urls import classify, is_allowed

logger = logging.getLogger("mia.build")


def setup_logging(verbose: bool = False) -> None:
    LOG_PATH.parent.mkdir(parents=True, exist_ok=True)
    logger.setLevel(logging.DEBUG if verbose else logging.INFO)
    logger.handlers.clear()
    logger.propagate = False
    fmt = logging.Formatter("%(asctime)s %(levelname)s %(message)s", "%Y-%m-%d %H:%M:%S")
    fh = logging.FileHandler(LOG_PATH, encoding="utf-8")
    fh.setFormatter(fmt)
    fh.setLevel(logging.DEBUG if verbose else logging.INFO)
    logger.addHandler(fh)
    # Console output (UTF-8 safe, short format).
    import sys

    sh = logging.StreamHandler(sys.stdout)
    sh.setFormatter(logging.Formatter("%(asctime)s %(message)s", "%H:%M:%S"))
    sh.setLevel(logging.INFO)
    logger.addHandler(sh)


def _raw_path_for(url: str, lang: str, collection: str) -> tuple[Path, str]:
    digest = hashlib.sha1(url.encode("utf-8")).hexdigest()
    raw_file = DATA_DIR / "raw" / lang / collection.replace("/", "_") / digest[:2] / f"{digest}.html"
    return raw_file, raw_file.relative_to(ROOT).as_posix()


def _fmt_duration(seconds: float) -> str:
    seconds = max(0, int(seconds))
    h, rem = divmod(seconds, 3600)
    m, s = divmod(rem, 60)
    if h:
        return f"{h}h{m:02d}m"
    if m:
        return f"{m}m{s:02d}s"
    return f"{s}s"


def build(
    *,
    delay: float = DEFAULT_DELAY,
    limit: int | None = None,
    refresh_errors: bool = False,
    verbose: bool = False,
    max_pages: int | None = None,
) -> dict:
    """Run the crawl/extract/load loop.

    Parameters
    ----------
    delay: seconds to wait between HTTP requests (robots.txt asks >= 1s).
    limit: stop after fetching this many pages in this run (resumable).
    refresh_errors: re-queue previously failed URLs before starting.
    max_pages: optional cap on total queued URLs (safety valve).
    """
    setup_logging(verbose)
    db_path = Path(DB_PATH)
    conn = connect(db_path)
    init_db(conn)

    if refresh_errors:
        n = requeue_errors(conn)
        conn.commit()
        logger.info("Re-queued %d previously failed URLs", n)

    for lang, collection, seed in SEEDS:
        if is_allowed(seed) or seed.endswith("/index.htm"):
            info = classify(seed)
            if info is None:
                # Seeds are allowed entry points even if the generic rules
                # would not classify them (e.g. unusual index name).
                info = (lang, collection)
            if enqueue(conn, seed, info[0], info[1]):
                logger.info("Seed queued: %s", seed)
    conn.commit()

    started = time.monotonic()
    fetched_this_run = 0
    content_this_run = 0
    errors_this_run = 0
    new_links_total = 0
    last_request = 0.0
    last_log = 0.0

    with Fetcher() as fetcher:
        while True:
            if limit is not None and fetched_this_run >= limit:
                break
            row = next_queued(conn)
            if row is None:
                break
            if max_pages is not None:
                total = conn.execute("SELECT COUNT(*) FROM pages").fetchone()[0]
                if total > max_pages:
                    logger.warning("Reached max_pages=%d; stopping", max_pages)
                    break

            url = row["url"]
            lang = row["lang"]
            collection = row["collection"]

            # Politeness: enforce delay between consecutive requests.
            wait = delay - (time.monotonic() - last_request)
            if wait > 0:
                time.sleep(wait)
            last_request = time.monotonic()
            result = fetcher.fetch(url)
            fetched_this_run += 1

            if not result.ok:
                errors_this_run += 1
                mark_page_error(conn, url, result.error or "fetch failed", result.status)
                conn.commit()
                logger.warning("ERROR %s -> %s", url, result.error)
            else:
                try:
                    html = decode_html(result.content, result.content_type)
                    parsed = extract_page(html, url, lang, collection)

                    raw_file, raw_rel = _raw_path_for(url, lang, collection)
                    raw_file.parent.mkdir(parents=True, exist_ok=True)
                    raw_file.write_bytes(result.content)

                    new_links = 0
                    for link in parsed.links:
                        info = classify(link)
                        if info and enqueue(conn, link, info[0], info[1]):
                            new_links += 1
                    new_links_total += new_links

                    doc_id: int | None = None
                    if parsed.kind == "content" and parsed.text:
                        chunks = chunk_text(parsed.text)
                        doc_id = upsert_document(
                            conn,
                            url=url,
                            lang=lang,
                            collection=collection,
                            author=parsed.author,
                            title=parsed.title,
                            heading=parsed.heading,
                            year=parsed.year,
                            source_info=parsed.source_info,
                            body=parsed.text,
                            word_count=parsed.word_count,
                            content_hash=parsed.content_hash,
                            raw_path=raw_rel,
                            chunks=chunks,
                        )
                        content_this_run += 1

                    mark_page_done(
                        conn,
                        url,
                        http_status=result.status or 200,
                        raw_path=raw_rel,
                        content_hash=parsed.content_hash,
                        word_count=parsed.word_count,
                        link_density=parsed.link_density,
                        kind=parsed.kind,
                        doc_id=doc_id,
                    )
                    conn.commit()
                    logger.info(
                        "OK %s | %s | %dw | %.2f links | %s | +%d links",
                        parsed.kind, lang, parsed.word_count, parsed.link_density,
                        parsed.title[:70], new_links,
                    )
                except Exception as exc:  # noqa: BLE001 - keep crawl alive
                    conn.rollback()
                    errors_this_run += 1
                    mark_page_error(conn, url, f"parse error: {type(exc).__name__}: {exc}")
                    conn.commit()
                    logger.exception("PARSE ERROR %s", url)

            now = time.monotonic()
            if fetched_this_run <= 3 or fetched_this_run % 20 == 0 or (now - last_log) > 60:
                last_log = now
                counts = dict(
                    conn.execute("SELECT status, COUNT(*) FROM pages GROUP BY status").fetchall()
                )
                n_docs = conn.execute("SELECT COUNT(*) FROM documents").fetchone()[0]
                done = counts.get("done", 0)
                queued = counts.get("queued", 0)
                errs = counts.get("error", 0)
                elapsed = now - started
                rate = fetched_this_run / elapsed if elapsed > 0 else 0.0
                eta = queued * (delay + 0.15)  # rough estimate incl. request time
                msg = (
                    f"progress fetched={fetched_this_run} done={done} queued={queued} "
                    f"errors={errs} docs={n_docs} new_docs_run={content_this_run} "
                    f"rate={rate:.2f}/s eta~{_fmt_duration(eta)}"
                )
                logger.info(msg)

    elapsed = time.monotonic() - started
    counts = dict(conn.execute("SELECT status, COUNT(*) FROM pages GROUP BY status").fetchall())
    n_docs = conn.execute("SELECT COUNT(*) FROM documents").fetchone()[0]
    n_chunks = conn.execute("SELECT COUNT(*) FROM chunks").fetchone()[0]
    summary = {
        "fetched_this_run": fetched_this_run,
        "content_this_run": content_this_run,
        "errors_this_run": errors_this_run,
        "new_links": new_links_total,
        "elapsed_s": round(elapsed, 1),
        "pages_done": counts.get("done", 0),
        "pages_queued": counts.get("queued", 0),
        "pages_error": counts.get("error", 0),
        "documents": n_docs,
        "chunks": n_chunks,
    }
    conn.close()
    logger.info("build finished: %s", summary)
    return summary
