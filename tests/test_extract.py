from __future__ import annotations

import sqlite3

import pytest

from mia.chunking import chunk_text
from mia.db import init_db, upsert_document
from mia.extract import decode_html, extract_page
from mia.query import make_fts_query, search_documents
from mia.urls import classify, normalize_url

SAMPLE_EN = """<html><head>
<meta http-equiv="Content-Type" content="text/html; charset=iso-8859-1" />
<meta name="Author" content="Karl Marx and Frederick Engels" />
<title>Communist Manifesto (Chapter 1)</title></head><body>
<p class="title"><a href="../../../index.htm">MIA</a>: <a href="index.htm">Manifesto</a>: Chapter 1</p>
<blockquote><div class="border">
<h1>Manifesto of the Communist Party</h1>
<p>A spectre is haunting Europe — the spectre of communism. All the powers of old Europe have entered into a holy alliance to exorcise this spectre.</p>
<p>Let us continue with the second paragraph of the text, long enough to matter for the word count threshold.</p>
<p class="information"><span class="info">Written:</span> February 1848</p>
<h3>Chapter I. Bourgeois and Proletarians</h3>
<p class="footer">Table of Contents: <a href="index.htm">Manifesto</a></p>
</div></blockquote></body></html>"""

SAMPLE_PT = """<html><head><meta charset="utf-8"><title>Burgueses e Proletários</title>
</head><body class="capitulo">
<nav><a href="../../../index.htm">MIA</a> &gt; <a href="../../index.htm">Marx/Engels</a></nav>
<header><h1>Manifesto do Partido Comunista</h1><h2>Karl Marx e Friedrich Engels</h2>
<div class="colab">Transcrição autorizada</div><hr></header>
<main>
<p>Anda um espectro pela Europa — o espectro do Comunismo.</p>
<p>Outro parágrafo de teste com acentuação: revolução, burguesia, proletariado.</p>
</main>
<footer><p class="note">Nota de rodapé</p></footer>
</body></html>"""


def test_normalize_and_classify():
    assert normalize_url("works/1848/communist-manifesto/ch01.htm#x",
                         "https://www.marxists.org/archive/marx/index.htm") == (
        "https://www.marxists.org/archive/marx/works/1848/communist-manifesto/ch01.htm")
    assert normalize_url("https://marxists.org/archive/lenin/index.htm") == (
        "https://www.marxists.org/archive/lenin/index.htm")
    assert normalize_url("https://example.com/x.htm") is None
    assert normalize_url("mailto:a@b.c") is None

    assert classify("https://www.marxists.org/archive/marx/works/1848/communist-manifesto/ch01.htm") == (
        "en", "archive/marx")
    assert classify("https://www.marxists.org/portugues/lenin/1917/04/04.htm") == (
        "pt", "portugues/lenin")
    # out of scope
    assert classify("https://www.marxists.org/archive/marx/photo/foo.htm") is None
    assert classify("https://www.marxists.org/archive/marx/works/download/manifesto.pdf") is None
    assert classify("https://www.marxists.org/archive/trotsky/index.htm") is None
    assert classify("https://www.marxists.org/admin/index.htm") is None


def test_decode_html():
    assert decode_html("<p>olá</p>".encode("utf-8")) == "<p>olá</p>"
    latin = '<meta charset="iso-8859-1"><p>ol\xe1</p>'.encode("latin-1")
    assert "olá" in decode_html(latin)
    # Mislabeled as latin-1 but really UTF-8.
    mis = b'<meta charset="iso-8859-1"><p>ol\xc3\xa1</p>'
    assert "olá" in decode_html(mis)


def test_extract_en():
    page = extract_page(SAMPLE_EN, "https://www.marxists.org/archive/marx/works/1848/communist-manifesto/ch01.htm",
                        "en", "archive/marx")
    assert page.title == "Communist Manifesto (Chapter 1)"
    assert page.heading == "Manifesto of the Communist Party"
    assert page.author == "marx-engels"
    assert page.year == 1848
    assert "spectre is haunting Europe" in page.text
    assert "MIA" not in page.text  # breadcrumb removed
    assert "Table of Contents" not in page.text  # footer removed
    assert "Written:" not in page.text  # metadata header removed from body
    assert "Written:" in page.source_info
    assert page.kind == "content"
    assert any(u.endswith("/archive/marx/works/1848/communist-manifesto/index.htm") for u in page.links)


def test_extract_pt():
    page = extract_page(SAMPLE_PT, "https://www.marxists.org/portugues/marx/1848/ManifestoDoPartidoComunista/cap1.htm",
                        "pt", "portugues/marx")
    assert page.heading == "Manifesto do Partido Comunista"
    assert "revolução" in page.text
    assert "Transcrição autorizada" not in page.text
    assert "Nota de rodapé" not in page.text
    assert page.author == "marx-engels"


def test_chunking():
    text = "\n\n".join(f"Parágrafo {i} " + ("palavra " * 40) for i in range(6))
    chunks = chunk_text(text, target_words=120, max_words=250)
    assert len(chunks) >= 2
    assert chunks[0].seq == 0
    assert all(c.text.strip() for c in chunks)
    # char offsets point inside the original text
    assert text[chunks[0].char_start:chunks[0].char_end].startswith("Parágrafo 0")


def test_search_roundtrip(tmp_path):
    db = sqlite3.connect(tmp_path / "t.db")
    db.row_factory = sqlite3.Row
    init_db(db)
    body = "Anda um espectro pela Europa — o espectro do Comunismo. Revolução e proletariado."
    doc_id = upsert_document(
        db, url="https://www.marxists.org/portugues/marx/x.htm", lang="pt",
        collection="portugues/marx", author="marx-engels",
        title="Manifesto do Partido Comunista", heading="Manifesto",
        year=1848, source_info="", body=body, word_count=12,
        content_hash="abc", raw_path=None, chunks=chunk_text(body),
    )
    db.commit()
    assert doc_id == 1
    # diacritics folded: "revolucao" finds "Revolução"
    res = search_documents(db, "revolucao", lang="pt")
    assert len(res) == 1 and res[0]["id"] == doc_id
    assert "«Revolução»" in res[0]["snip"] or "Revolução" in res[0]["snip"]
    assert search_documents(db, "espectro comunismo", author="lenin") == []
    assert make_fts_query("luta de classes") == '"luta"* AND "de"* AND "classes"*'
    # update document and ensure FTS stays in sync
    upsert_document(
        db, url="https://www.marxists.org/portugues/marx/x.htm", lang="pt",
        collection="portugues/marx", author="marx-engels",
        title="Manifesto do Partido Comunista", heading="Manifesto",
        year=1848, source_info="", body="Texto novo sobre comunismo.",
        word_count=4, content_hash="def", raw_path=None, chunks=chunk_text("Texto novo sobre comunismo."),
    )
    db.commit()
    assert search_documents(db, "revolucao") == []
    assert len(search_documents(db, "comunismo")) == 1
