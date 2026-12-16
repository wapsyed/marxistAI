"""Polite HTTP fetching with retries and backoff."""

from __future__ import annotations

import time
from dataclasses import dataclass

import httpx

from .config import MAX_RETRIES, REQUEST_TIMEOUT, USER_AGENT


@dataclass
class FetchResult:
    ok: bool
    status: int | None
    content: bytes = b""
    content_type: str | None = None
    error: str | None = None
    attempts: int = 1


class Fetcher:
    def __init__(self, timeout: float = REQUEST_TIMEOUT, max_retries: int = MAX_RETRIES,
                 user_agent: str = USER_AGENT) -> None:
        self.max_retries = max_retries
        self._client = httpx.Client(
            follow_redirects=True,
            timeout=timeout,
            headers={
                "User-Agent": user_agent,
                "Accept": "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
                "Accept-Language": "en,pt;q=0.8",
            },
            limits=httpx.Limits(max_connections=2, max_keepalive_connections=2),
        )

    def close(self) -> None:
        self._client.close()

    def __enter__(self) -> "Fetcher":
        return self

    def __exit__(self, *exc) -> None:
        self.close()

    def fetch(self, url: str) -> FetchResult:
        last_error = "unknown error"
        status: int | None = None
        for attempt in range(1, self.max_retries + 1):
            try:
                resp = self._client.get(url)
                status = resp.status_code
                if status == 200:
                    return FetchResult(
                        ok=True,
                        status=status,
                        content=resp.content,
                        content_type=resp.headers.get("content-type"),
                        attempts=attempt,
                    )
                if status in (429, 500, 502, 503, 504):
                    last_error = f"HTTP {status}"
                    retry_after = resp.headers.get("retry-after")
                    wait = float(retry_after) if (retry_after or "").isdigit() else 3.0 * attempt
                elif status in (404, 410):
                    return FetchResult(ok=False, status=status, error=f"HTTP {status}", attempts=attempt)
                else:
                    last_error = f"HTTP {status}"
                    wait = 2.0 * attempt
            except (httpx.TimeoutException, httpx.TransportError, httpx.HTTPError) as exc:
                last_error = f"{type(exc).__name__}: {exc}"
                wait = 2.0 * attempt
            if attempt < self.max_retries:
                time.sleep(min(wait, 30.0))
        return FetchResult(ok=False, status=status, error=last_error, attempts=self.max_retries)
