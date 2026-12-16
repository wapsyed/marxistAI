"""Project configuration: paths, seeds, crawl rules and politeness settings."""

from __future__ import annotations

from pathlib import Path

# Repository root (parent of the ``mia`` package).
ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
RAW_DIR = DATA_DIR / "raw"
DB_DIR = DATA_DIR / "db"
DB_PATH = DB_DIR / "mia.db"
EXPORT_DIR = DATA_DIR / "export"
LOG_PATH = DATA_DIR / "build.log"

BASE_URL = "https://www.marxists.org"
ALLOWED_HOSTS = {"www.marxists.org", "marxists.org"}

# (lang, collection, seed url)
SEEDS: list[tuple[str, str, str]] = [
    ("en", "archive/marx", f"{BASE_URL}/archive/marx/index.htm"),
    ("en", "archive/lenin", f"{BASE_URL}/archive/lenin/index.htm"),
    ("pt", "portugues/marx", f"{BASE_URL}/portugues/marx/index.htm"),
    ("pt", "portugues/lenin", f"{BASE_URL}/portugues/lenin/index.htm"),
]

# URL path prefix -> (lang, collection)
COLLECTIONS: dict[str, tuple[str, str]] = {
    "/archive/marx/": ("en", "archive/marx"),
    "/archive/lenin/": ("en", "archive/lenin"),
    "/portugues/marx/": ("pt", "portugues/marx"),
    "/portugues/lenin/": ("pt", "portugues/lenin"),
}

# Path segments that never contain readable works (images, audio, scans,
# download bundles, admin pages...). Matched case-insensitively.
EXCLUDED_SEGMENTS = {
    "photo",
    "photos",
    "audio",
    "audiobooks",
    "img",
    "images",
    "image",
    "pics",
    "pic",
    "scans",
    "scan",
    "download",
    "downloads",
    "admin",
    "cgi-bin",
    "webstats",
}

# Extensions that are never fetched as text.
BINARY_EXTENSIONS = {
    ".pdf", ".doc", ".docx", ".odt", ".rtf", ".txt", ".epub", ".mobi",
    ".prc", ".azw", ".azw3", ".zip", ".rar", ".7z", ".gz", ".tar",
    ".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg", ".bmp", ".ico",
    ".mp3", ".ogg", ".wav", ".m4a", ".mp4", ".avi", ".mov", ".webm",
    ".css", ".js", ".json", ".xml", ".rss", ".php", ".asp", ".jsp",
    ".ps", ".eps", ".xls", ".xlsx", ".ppt", ".pptx",
}

PAGE_EXTENSIONS = {".htm", ".html"}

USER_AGENT = (
    "marxistAI-corpus-builder/0.1 (personal research corpus; "
    "respects robots.txt; contact: wasimvacinas@gmail.com)"
)

DEFAULT_DELAY = 1.0          # seconds between requests (robots.txt Crawl-delay: 1)
REQUEST_TIMEOUT = 40.0
MAX_RETRIES = 3

# Extraction / chunking
MIN_WORDS = 40               # shorter pages are treated as indexes/navigation
MAX_LINK_DENSITY = 0.40      # pages dominated by link text are treated as indexes
MAX_LINKS_PER_100_WORDS = 6.0  # link lists (works indexes, TOCs) are dropped
CHUNK_TARGET_WORDS = 600
CHUNK_MAX_WORDS = 900
