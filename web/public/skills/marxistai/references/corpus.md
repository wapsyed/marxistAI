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
- `refs` — reference texts: id, slug, org, title, published, source_url, path, body.

Authors (`author` column): `marx`, `engels`, `marx-engels`, `lenin`, `unknown`.

## Site database (Neon Postgres)

Mirror of `documents` and `chunks`, plus:

- `public.immutable_unaccent(text)` — IMMUTABLE wrapper around `unaccent`.
- `documents.fts` — generated `tsvector` (`simple` config + `immutable_unaccent`) over
  title + heading + body, GIN indexed.
- `refs` — id, slug, org, title, published, source_url, path, body, created_at.

Connection: `DATABASE_URL` (pooled, HTTP driver `@neondatabase/serverless`) and
`DATABASE_URL_UNPOOLED` (sync script with `pg`). Both live in `web/.env.local`
(pulled with `vercel env pull .env.local`).

## Snapshot (query again; numbers grow while the crawl runs)

- ~6,459 documents and ~13.3 million words. The SQLite database (with its FTS index)
  is a few hundred MB; the raw HTML cache lives in `data/raw/`.
- 4 main authors + small `unknown` bucket (~1%).
- Largest decade: 1840s (~1,000 documents). Peak years: 1848, 1849, 1859.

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

### Postgres / Neon (what the site runs)

```sql
WITH q AS (
  SELECT websearch_to_tsquery('simple', public.immutable_unaccent($1)) AS query
)
SELECT d.id, d.title, d.author, d.lang, d.collection, d.year, d.word_count, d.url,
       ts_rank(d.fts, q.query)::float8 AS rank,
       ts_headline('simple', d.body, q.query,
         'StartSel=«, StopSel=», MaxWords=40, MinWords=18, MaxFragments=2, FragmentDelimiter= … ') AS snippet
FROM documents d, q
WHERE d.fts @@ q.query
  AND ($2::text IS NULL OR d.author = $2)
  AND ($3::text IS NULL OR d.lang = $3)
ORDER BY rank DESC, d.word_count DESC, d.id ASC
LIMIT $4 OFFSET $5;
```

Before sending a query, drop PT/EN stopwords (see `web/lib/search.ts`);
`websearch_to_tsquery` supports `"phrase"`, `OR`, and `-exclude`.

Useful aggregates:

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
| `/pt`, `/en` | Home: search, KPIs, compact Fig. 1, featured works, authors, skill band |
| `/pt/busca?q=…&autor=&idioma=&colecao=&ano=&pagina=` | Full-text search and filters |
| `/pt/obra/{id}` | Reader: metadata, credits, full body, related works |
| `/pt/referencias` | Reference texts from collectives/organizations (currently empty) |
| `/pt/estatisticas` | Five Nature-style figures + top 10 longest works table |
| `/pt/skill` | Install and usage guide for the skills (public downloads) |

### Commands

```powershell
# local corpus
.venv\Scripts\python.exe -m mia stats
.venv\Scripts\python.exe -m mia search "luta de classes" --lang pt
.venv\Scripts\python.exe -m mia build            # continue crawl (respects 1 req/s)

# sync SQLite snapshot -> Neon (documents + chunks + refs)
cd web
node --env-file=.env.local scripts/sync.mjs

# site
npm run dev
npm run build
vercel --prod
```
