# Corpus & database reference

## Sources and scope

| Language | Collection key | marxists.org prefix |
| --- | --- | --- |
| English | `archive/marx` | `/archive/marx/` (Marx + Engels) |
| English | `archive/lenin` | `/archive/lenin/` |
| Portuguese | `portugues/marx` | `/portugues/marx/` |
| Portuguese | `portugues/lenin` | `/portugues/lenin/` |

Collected by the Python package `mia/` (repo root): HTML pages only, index/navigation
pages skipped, 1 request/second (`robots.txt` Crawl-delay), resumable.

## Local SQLite (`data/db/mia.db`)

Tables:

- `pages` — crawl ledger (url, lang, collection, status, fetched_at, raw_path, kind, doc_id).
- `documents` — id, url, lang (`pt`/`en`), collection, author, title, heading, year,
  source_info, body, word_count, content_hash, raw_path, fetched_at.
- `documents_fts` — FTS5 over title, heading, body (`unicode61 remove_diacritics 2`).
- `chunks` — legacy text chunks (id, document_id, seq, text, char_start, char_end, token_estimate). Not used by the site anymore.

Authors (`author` column): `marx`, `engels`, `marx-engels`, `lenin`, `unknown`.
Authors, collections and sources are not hardcoded in the UI: `/referencias` facets
come from the exported stats, and `source` is derived from the document URL host
(`marxists.org` today), so other sources can be compiled later.

## Static site data (no database at build/runtime)

The site is a Next.js static export deployed to GitHub Pages (and mirrored on
Vercel). `web/scripts/export-corpus.mjs` reads SQLite and writes:

- `web/public/corpus/docs/<floor(id/500)>/<id>.json` — one file per document
  (body + metadata + `source`), fetched by the reader shell `/obra/?id=<id>`.
- `web/public/corpus/catalog.json` — compact metadata tuples for browsing.
- `web/data/corpus-stats.json` — totals, facets, decade/language/histogram/bubble
  data, featured works (used by home, skill "Sobre o acervo" and references facets).

Search is client-side: `web/scripts/build-static.mjs` writes one static HTML file per
document (`out/pt/obra/<id>/index.html`, with `data-pagefind-body`, filters and
metadata, plus a meta-refresh to the reader) and runs Pagefind to build
`out/pagefind/`. `out/en/obra/<id>/index.html` and the EN half are small redirect
stubs. Search filters: `author`, `lang`, `collection`, `source`, `year`.

## Snapshot (query again; numbers grow while the crawl runs)

- 22,272 documents and 21.1 million words (see `web/data/corpus-stats.json` for the
  latest export). The SQLite database (with its FTS index) is a few hundred MB; the
  raw HTML cache lives in `data/raw/`.
- 4 main authors + small `unknown` bucket (~1%).

## Search recipes

### SQLite (local, fast, offline)

```sql
SELECT d.id, d.title, d.author, d.year, d.word_count, d.url,
       snippet(documents_fts, 2, '«', '»', '…', 24) AS snippet
FROM documents_fts
JOIN documents d ON d.id = documents_fts.rowid
WHERE documents_fts MATCH 'luta AND classes'
ORDER BY bm25(documents_fts, 5.0, 3.0, 1.0)
LIMIT 10;
```

FTS5 syntax: `AND`, `OR`, `NOT`, `"exact phrase"`, `term*`. Diacritics are folded
(`revolucao` finds `revolução`).

### On the site (static build)

- `/pt/referencias` and `/en/referencias`: Pagefind search (`pagefind.search(q, {
  filters: { author, source, lang, collection, year } })`) plus catalogue browse from
  `catalog.json` when there is no text query. Legacy `/busca?q=…` redirects there.
- The reader `/obra/?id=<id>` loads one JSON file from `public/corpus/docs/`.

Useful aggregates (run in SQLite; the export script precomputes most of them):

```sql
-- counts by author / language / collection
SELECT author, count(*)::int n, sum(word_count)::bigint words
FROM documents GROUP BY author ORDER BY n DESC;

-- documents per decade and language
SELECT (year / 10) * 10 AS decade,
       count(*) FILTER (WHERE lang = 'en')::int AS en,
       count(*) FILTER (WHERE lang = 'pt')::int AS pt
FROM documents WHERE year BETWEEN 1800 AND 2009
GROUP BY 1 ORDER BY 1;

-- average publication year per author (bubble chart)
SELECT author, count(*)::int n, sum(word_count)::bigint words,
       avg(year) FILTER (WHERE year BETWEEN 1800 AND 2009)::float8 avg_year
FROM documents GROUP BY author ORDER BY n DESC;

-- word-count histogram buckets 1..8
SELECT CASE WHEN word_count < 500 THEN 1 WHEN word_count < 1000 THEN 2
            WHEN word_count < 2000 THEN 3 WHEN word_count < 5000 THEN 4
            WHEN word_count < 10000 THEN 5 WHEN word_count < 20000 THEN 6
            WHEN word_count < 50000 THEN 7 ELSE 8 END AS bucket,
       count(*)::int n
FROM documents GROUP BY 1 ORDER BY 1;
```

A document may be a chapter or a part of a longer work (e.g. "Capital Vol. I – Chapter
Twenty-Five"); titles in Portuguese sometimes carry a numeric suffix ("- 1", "- 2").
Check `heading` and the marxists.org URL before describing something as a complete work.

## Site routes

| Route | Purpose |
| --- | --- |
| `/pt`, `/en` | Home: search, KPIs, Gapminder preview, featured works, authors, skill band |
| `/pt/referencias?q=…&autor=&fonte=&idioma=&colecao=&ano=&pagina=` | Catalogue + Pagefind full-text search with filters (PT/EN) |
| `/pt/busca?q=…` | Legacy redirect to `/referencias` |
| `/pt/obra/?id={id}` | Reader shell: metadata, credits, full body, related works |
| `/pt/obra/{id}` | Legacy redirect stub (same for `/en/obra/{id}`) |
| `/pt/estatisticas` | 7 socioeconomic figures (Gapminder, HDI, education, health, industry, labour, Gini) + reading list |
| `/pt/skill` | Install guide, public downloads, collapsible “Sobre o acervo” (5 bibliographic figures) |
| `/pt/exemplos`, `/en/examples` | Examples gallery made with the skill |

### Commands

```powershell
# local corpus
.venv\Scripts\python.exe -m mia stats
.venv\Scripts\python.exe -m mia search "luta de classes" --lang pt
.venv\Scripts\python.exe -m mia build            # continue crawl (respects 1 req/s)

# site (from web/)
npm run export-corpus     # SQLite -> public/corpus + data/corpus-stats.json
npm run sync-skills       # mirror skills/ -> public/skills + lib/install-prompt.ts
npm run dev               # local dev
$env:NEXT_PUBLIC_BASE_PATH='/marxistAI'; npm run build   # static export + Pagefind in out/
# push to main -> GitHub Actions deploys GitHub Pages; Vercel mirror builds without base path
```
