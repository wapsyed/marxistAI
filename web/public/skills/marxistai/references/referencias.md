# References, catalogue & publishing (W7)

`/pt/referencias` and `/en/referencias` are the **full catalogue and search** of the
archive: every text in the database, from every author and every compiled source
(today `marxists.org`; other domains can be added later). Old `/busca` URLs redirect
here preserving the query string.

## What the page does

- **Full-text search** via Pagefind (client-side, static index in `out/pagefind/`).
  Filters: `autor` (author code), `fonte` (source host, e.g. `marxists.org`),
  `idioma` (`pt`/`en`), `colecao` (collection), `ano` (4-digit year). Pagination with
  `pagina`. Search is diacritic-insensitive (`revolucao` finds `revolução`).
- **Catalogue browse** without a query: the client loads
  `public/corpus/catalog.json` (`[id, title, author, lang, collection, source, year,
  word_count]` per document) and filters/sorts (longest first) in memory.
- **Facets** (authors, sources, languages, collections, counts) come from
  `web/data/corpus-stats.json`, generated from SQLite — no hardcoded author/source lists.
- **External reading**: the bottom of the page reuses the “Para ler mais / Read more”
  cards (Oxfam, ILOSTAT, OECD/AIAS ICTWSS, WID, DIEESE, EPI) defined in
  `web/lib/i18n.ts` under `stats.social.reading`.

## Files and pipeline

```
web/scripts/export-corpus.mjs      SQLite -> static corpus files
web/public/corpus/docs/<bucket>/<id>.json   one file per document (body + metadata)
web/public/corpus/catalog.json     tuple catalogue for browsing
web/data/corpus-stats.json         totals, facets, chart data, featured works
web/scripts/build-static.mjs       next build -> per-document HTML + Pagefind index
web/components/CatalogExplorer.tsx search + browse UI
web/app/[locale]/referencias/      catalogue page (server shell + client explorer)
web/app/[locale]/obra/             reader shell (?id=<id>), fetches one JSON per work
web/app/[locale]/busca/            legacy redirect -> /referencias
```

## Adding authors or sources

1. Extend the crawler (`mia/`) or import script to add rows to `documents` in
   `data/db/mia.db`. `source` is derived from the document URL host (`www.` stripped),
   so a new domain automatically becomes a new facet value; `author`, `lang` and
   `collection` are free-form codes.
2. Update the display-name maps in `web/lib/i18n.ts` (`authors`, `langs`,
   `collections`) and `SOURCE_NAMES` in `CatalogExplorer.tsx` / `ReaderClient.tsx`
   when you want friendly names (unknown codes fall back to the raw code).
3. Run from `web/`:
   ```powershell
   npm run export-corpus     # rewrites public/corpus + data/corpus-stats.json
   npm run sync-skills       # mirrors skills/ -> public/skills and lib/install-prompt.ts
   npm run build             # static export + HTML stubs + Pagefind index (out/)
   ```
4. Commit the regenerated corpus files (each document is its own small JSON file,
   well under GitHub's 100 MB per-file limit) and push to `main`. GitHub Actions
   builds and deploys GitHub Pages at `https://wapsyed.github.io/marxistAI/`
   (`NEXT_PUBLIC_BASE_PATH=/marxistAI`). The Vercel mirror builds the same repo
   without the base path.

## Reader URLs

- Current: `/pt/obra/?id=<id>` (client-fetched `/corpus/docs/<bucket>/<id>.json`).
- Legacy: `/pt/obra/<id>/` and `/en/obra/<id>/` are tiny HTML redirect pages created
  by `scripts/build-static.mjs` (the PT page also carries the text + filter metadata
  that Pagefind indexes; the EN stub is only a redirect).
- Source documents stay attributed to their original URL (`source_info`, “Abrir fonte
  original”); many translations are copyrighted — credit marxists.org and do not
  redistribute the raw dump.
