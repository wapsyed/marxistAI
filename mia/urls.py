"""URL normalisation and crawl-scope rules."""

from __future__ import annotations

import re
from urllib.parse import quote, urljoin, urlsplit, urlunsplit

from .config import (
    ALLOWED_HOSTS,
    BASE_URL,
    BINARY_EXTENSIONS,
    COLLECTIONS,
    EXCLUDED_SEGMENTS,
    PAGE_EXTENSIONS,
)

_MULTI_SLASH = re.compile(r"/{2,}")


def normalize_url(href: str, base: str = BASE_URL) -> str | None:
    """Resolve ``href`` against ``base`` and return a canonical https URL.

    Returns ``None`` for non-http(s) links, external hosts, or empty hrefs.
    Fragments and query strings are dropped; the host is normalised to
    ``www.marxists.org`` and the scheme to ``https``.
    """
    if not href:
        return None
    href = href.strip()
    if not href or href.startswith(("#", "mailto:", "javascript:", "data:")):
        return None
    try:
        absolute = urljoin(base, href)
        parts = urlsplit(absolute)
    except ValueError:
        return None
    if parts.scheme.lower() not in ("http", "https"):
        return None
    host = (parts.hostname or "").lower()
    if host not in ALLOWED_HOSTS:
        return None
    path = _MULTI_SLASH.sub("/", parts.path or "/")
    if not path.startswith("/"):
        path = "/" + path
    # Percent-encode characters that are unsafe in a URL path, keeping
    # existing percent-escapes untouched.
    path = quote(path, safe="/%:@!$&'()*+,;=-._~")
    return urlunsplit(("https", "www.marxists.org", path, "", ""))


def classify(url: str) -> tuple[str, str] | None:
    """Return ``(lang, collection)`` if ``url`` is inside the allowed scope."""
    parts = urlsplit(url)
    path = parts.path
    lower_path = path.lower()

    for prefix, info in COLLECTIONS.items():
        if not lower_path.startswith(prefix):
            continue
        rest = path[len(prefix):]
        segments = [s for s in rest.split("/") if s]
        if not segments:
            return None
        if any(seg.lower() in EXCLUDED_SEGMENTS for seg in segments[:-1]):
            return None
        filename = segments[-1].lower()
        if filename in EXCLUDED_SEGMENTS:
            return None
        # Only crawl HTML pages; everything else (PDF, DOCX, EPUB, images,
        # audio...) is out of scope for the text corpus.
        if any(filename.endswith(ext) for ext in BINARY_EXTENSIONS):
            return None
        stem, dot, ext = filename.rpartition(".")
        if not dot or ("." + ext) not in PAGE_EXTENSIONS:
            return None
        return info
    return None


def is_allowed(url: str) -> bool:
    return classify(url) is not None
