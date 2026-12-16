"""HTML decoding and boilerplate-free text/metadata extraction."""

from __future__ import annotations

import hashlib
import re
import unicodedata
from dataclasses import dataclass, field
from urllib.parse import urlsplit

from bs4 import BeautifulSoup, NavigableString, Tag

from .config import MAX_LINK_DENSITY, MAX_LINKS_PER_100_WORDS, MIN_WORDS
from .urls import normalize_url

_ZERO_WIDTH = re.compile(r"[\u200b\u200c\u200d\ufeff]")
_WS = re.compile(r"\s+")

_BLOCK_LEAF = {
    "p", "h1", "h2", "h3", "h4", "h5", "h6", "pre", "li",
    "dt", "dd", "figcaption", "address", "caption",
}
_BLOCK_CONTAINER = {
    "div", "section", "article", "main", "blockquote", "ul", "ol", "dl",
    "table", "tbody", "thead", "tfoot", "center", "body", "html", "figure",
    "fieldset", "details",
}
_STRIP_TAGS = [
    "script", "style", "noscript", "iframe", "form", "button", "select",
    "textarea", "object", "embed", "svg", "canvas", "nav", "footer",
    "header", "aside",
]
_STRIP_CLASSES = {"footer", "skip", "datas", "colab", "noprint", "printonly"}
# Table-of-contents / index markers: pages made of these are navigation.
_TOC_CLASSES = {"toc", "toc1", "toc2", "toc3", "index", "index-list", "toc-list", "contents"}

# Labels used by MIA bibliographic header blocks, e.g.
# <p class="information"><span class="info">Written:</span> 1884</p>
_HEADER_LABELS = {
    "published", "written", "source", "translated", "transcription",
    "html markup", "public domain", "first published", "first publisher",
    "date", "note", "notes", "original", "translation", "transcribed",
    "edited", "copyleft", "copyright", "online", "scanned", "transcriber",
    "html", "markup", "proofread", "translation", "translated by",
}


@dataclass
class ParsedPage:
    url: str
    title: str = ""
    heading: str = ""
    meta_author: str = ""
    author: str = "unknown"
    year: int | None = None
    text: str = ""
    source_info: str = ""
    links: list[str] = field(default_factory=list)
    word_count: int = 0
    link_density: float = 0.0
    links_per_100w: float = 0.0
    content_hash: str = ""
    kind: str = "index"  # "content" or "index"


def collapse_ws(text: str) -> str:
    text = _ZERO_WIDTH.sub("", text or "")
    return _WS.sub(" ", text.replace("\xa0", " ")).strip()


def decode_html(content: bytes, content_type: str | None = None) -> str:
    """Decode HTML bytes trying UTF-8 first, then declared/legacy encodings."""
    if content.startswith(b"\xef\xbb\xbf"):
        return content[3:].decode("utf-8", "replace")
    if content.startswith((b"\xff\xfe", b"\xfe\xff")):
        return content.decode("utf-16", "replace")

    declared: list[str] = []
    if content_type:
        m = re.search(r"charset\s*=\s*([A-Za-z0-9_\-]+)", content_type, re.I)
        if m:
            declared.append(m.group(1))
    m = re.search(rb"charset\s*=\s*[\"']?\s*([A-Za-z0-9_\-]+)", content[:8192], re.I)
    if m:
        declared.append(m.group(1).decode("ascii", "ignore"))

    candidates: list[str] = []
    for enc in declared:
        candidates.append(enc.lower())
    candidates += ["utf-8", "cp1252", "latin-1"]

    # UTF-8 strict first unless a different encoding is declared AND the
    # bytes are not valid UTF-8 (handled by the loop below).
    utf8_ok = False
    try:
        content.decode("utf-8")
        utf8_ok = True
    except UnicodeDecodeError:
        pass
    if utf8_ok:
        # ASCII is valid under any encoding; non-ASCII valid UTF-8 is almost
        # always really UTF-8 on MIA, even when mislabelled.
        return content.decode("utf-8")

    seen: set[str] = set()
    for enc in candidates:
        enc = enc.strip().lower()
        if enc in ("latin1", "latin-1", "iso-8859-1", "iso8859-1", "windows-1252"):
            enc = "cp1252"
        if enc in seen:
            continue
        seen.add(enc)
        try:
            return content.decode(enc)
        except (UnicodeDecodeError, LookupError):
            continue
    return content.decode("utf-8", "replace")


def _meta(soup: BeautifulSoup, *names: str) -> str:
    for name in names:
        tag = soup.find("meta", attrs={"name": re.compile(rf"^{re.escape(name)}$", re.I)})
        if tag and tag.get("content"):
            return collapse_ws(tag["content"])
    return ""


def _clean_title(title: str) -> str:
    title = collapse_ws(title)
    # Drop common site suffixes while preserving real titles.
    title = re.sub(r"\s*[-|–]\s*Marxists Internet Archive\s*$", "", title, flags=re.I)
    return title.strip()


def _extract_blocks(root: Tag) -> list[str]:
    blocks: list[str] = []

    def add(text: str) -> None:
        text = collapse_ws(text)
        if text and (not blocks or blocks[-1] != text):
            blocks.append(text)

    def walk(el: Tag) -> None:
        for child in el.children:
            if isinstance(child, NavigableString):
                add(str(child))
            elif isinstance(child, Tag):
                name = child.name
                if name in _BLOCK_LEAF:
                    add(child.get_text(" "))
                elif name == "tr":
                    cells = [
                        collapse_ws(c.get_text(" "))
                        for c in child.find_all(["td", "th"], recursive=False)
                    ]
                    cells = [c for c in cells if c]
                    if cells:
                        add(" | ".join(cells))
                elif name in _BLOCK_CONTAINER:
                    walk(child)
                elif name in ("br", "hr", "img", "input"):
                    continue
                else:
                    add(child.get_text(" "))

    walk(root)
    return blocks


def _normalise_author(meta_author: str, title: str, heading: str, top_text: str,
                      collection: str) -> str:
    if collection.endswith("lenin"):
        return "lenin"

    def fold(s: str) -> str:
        s = unicodedata.normalize("NFKD", s or "")
        s = "".join(ch for ch in s if not unicodedata.combining(ch))
        return s.lower()

    def detect(blob: str) -> str | None:
        blob = fold(blob)
        has_marx = bool(re.search(r"\bmarx\b", blob))
        has_engels = "engels" in blob
        if has_marx and has_engels:
            return "marx-engels"
        if has_engels:
            return "engels"
        if has_marx:
            return "marx"
        return None

    for blob in (meta_author, title, heading, top_text[:800]):
        slug = detect(blob)
        if slug:
            return slug
    return "unknown"


def extract_year(url: str, source_info: str, title: str) -> int | None:
    path = urlsplit(url).path
    m = re.search(r"/(1[5-9]\d{2}|20\d{2})(?:/|$)", path)
    if m:
        return int(m.group(1))
    for blob in (source_info, title):
        m = re.search(r"\b(1[5-9]\d{2}|20\d{2})\b", blob or "")
        if m:
            return int(m.group(1))
    return None


def _is_header_info_block(p: Tag) -> bool:
    span = p.find("span", class_="info")
    if span is None:
        return False
    label = collapse_ws(span.get_text(" ")).lower().strip(" :")
    if label in _HEADER_LABELS:
        return True
    # Any short non-numeric label ending with ':' is bibliographic metadata.
    raw = collapse_ws(span.get_text(" ")).lower()
    return raw.endswith(":") and not re.search(r"\d", raw)


def extract_page(html: str, url: str, lang: str, collection: str) -> ParsedPage:
    soup = BeautifulSoup(html, "lxml")

    # Collect links before removing anything.
    links: list[str] = []
    seen_links: set[str] = set()
    for a in soup.find_all(["a", "area"], href=True):
        nu = normalize_url(a["href"], url)
        if nu and nu not in seen_links:
            seen_links.add(nu)
            links.append(nu)

    meta_title = _meta(soup, "title", "og:title")
    doc_title = meta_title or _clean_title(soup.title.get_text(" ") if soup.title else "")
    meta_author = _meta(soup, "author", "creator")

    # Some templates (newer Portuguese pages) place the <h1> and the author
    # byline in a <header> outside <main>; remember them before stripping.
    fallback_heading = ""
    for h in soup.find_all(["h1", "h2", "h3"]):
        t = collapse_ws(h.get_text(" "))
        if t and len(t) > 2:
            fallback_heading = t
            break
    header_tag = soup.find("header")
    header_byline = collapse_ws(header_tag.get_text(" "))[:500] if header_tag else ""

    main = soup.find("main")
    root: Tag = main if main is not None else (soup.body or soup)

    # Capture bibliographic header blocks (classic MIA pages use spans like
    # <span class="info">Written:</span> or <span class="info">Source:</span>)
    # before removing them from the searchable body text.
    source_parts: list[str] = []
    for p in root.find_all("p", class_="information"):
        if _is_header_info_block(p):
            source_parts.append(collapse_ws(p.get_text(" ")))
    source_info = " ".join(source_parts)[:1000]

    for tag in root.find_all(_STRIP_TAGS):
        tag.decompose()
    for tag in list(root.find_all(True)):
        if tag.decomposed:
            continue
        classes = tag.get("class") or []
        if isinstance(classes, str):
            classes = [classes]
        classes_l = {c.lower() for c in classes}
        if classes_l & _STRIP_CLASSES:
            tag.decompose()
            continue
        if tag.name == "p" and "information" in classes_l and _is_header_info_block(tag):
            tag.decompose()

    # Breadcrumb line at the very top of classic MIA pages:
    # <p class="title"><a>MIA</a>: ... : Chapter 1</p>
    for p in list(root.find_all("p", class_="title")):
        if p.decomposed:
            continue
        if p.find("a") and p.find_previous(["h1", "h2", "h3"]) is None:
            p.decompose()
            continue
        if p.find("a") and "MIA" in p.get_text(" "):
            p.decompose()

    # Heading: first non-empty heading in the content root, else <title>.
    heading = ""
    for h in root.find_all(["h1", "h2", "h3"]):
        t = collapse_ws(h.get_text(" "))
        if t and len(t) > 2:
            heading = t
            break
    if not heading:
        heading = fallback_heading

    blocks = _extract_blocks(root)
    text = "\n\n".join(blocks)

    word_count = len(text.split())
    root_text_len = len(collapse_ws(root.get_text(" ")))
    anchors = root.find_all("a")
    anchor_len = sum(len(collapse_ws(a.get_text(" "))) for a in anchors)
    link_density = min(1.0, anchor_len / root_text_len) if root_text_len else 1.0
    links_per_100w = (len(anchors) / word_count * 100.0) if word_count else 999.0

    toc_markers = 0
    for tag in root.find_all(True):
        classes = tag.get("class") or []
        if isinstance(classes, str):
            classes = [classes]
        if {c.lower() for c in classes} & _TOC_CLASSES:
            toc_markers += 1

    is_redirect = (
        bool(soup.find("meta", attrs={"http-equiv": re.compile(r"^refresh$", re.I)}))
        or (doc_title or "").strip().lower() in {"redirecionamento", "redirect", "redirecting"}
    )
    is_content = (
        word_count >= MIN_WORDS
        and link_density <= MAX_LINK_DENSITY
        and links_per_100w <= MAX_LINKS_PER_100_WORDS
        and toc_markers < 4
        and not is_redirect
    )
    kind = "content" if is_content else "index"
    content_hash = hashlib.sha1(text.encode("utf-8")).hexdigest() if text else ""

    title = doc_title or heading or "(untitled)"
    top_text = " ".join(blocks[:6])[:1200]
    author = _normalise_author(
        meta_author, title, heading, f"{header_byline} {top_text}", collection
    )
    year = extract_year(url, source_info, title)

    return ParsedPage(
        url=url,
        title=title,
        heading=heading,
        meta_author=meta_author,
        author=author,
        year=year,
        text=text,
        source_info=source_info,
        links=links,
        word_count=word_count,
        link_density=round(link_density, 4),
        links_per_100w=round(links_per_100w, 2),
        content_hash=content_hash,
        kind=kind,
    )
