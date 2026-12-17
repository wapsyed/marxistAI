# Workflows W1–W9 — step by step

Every workflow ends with the universal checks from `SKILL.md`: facts from the corpus,
citations verified, PT + EN parity, short copy, red + earth tokens.

## W1 — Corpus search & retrieval

1. Turn the question into 1–3 search queries (PT and EN synonyms; drop stopwords).
2. Query local SQLite (`data/db/mia.db`) or the static corpus export (see `corpus.md`) — filters: `author`,
   `lang`, `collection`, `year`.
3. Prefer relevant whole works over fragments; read `title`, `heading`, `word_count`.
4. Deliver: ranked results (id, title, author, year, language, snippet) + a short note
   on coverage ("N documentos em PT e EN").
5. Never present search snippets as verified quotations — open the document (`W2`).

## W2 — Close reading & citation

1. Load the document row by id (body, metadata, `source_info`, original URL).
2. Identify the exact passage; quote verbatim (5–8 word check in `body`).
3. Check if the row is a chapter/preface/part; label it correctly.
4. Cite in the user's language using `citacao.md`; add archive id + URLs.
5. For PT ↔ EN comparisons, fetch both rows separately and note edition differences.

## W3 — Comparative synthesis

1. Define the theme and the authors/period.
2. Search both languages; collect ≥ 2 documents per claim (at least one primary).
3. Build a claim table: claim → author → work → year → quote → id/URL.
4. Write a concise synthesis (PT + EN summary if asked); every claim carries a citation.
5. Flag gaps explicitly ("o corpus coletado não contém…") instead of filling from memory;
   add the credit/license note for long quotes.

## W4 — Social-statistics figures (Nature style)

1. Load `references/figuras.md` and the base charts section in
   `../aesthetic-science/SKILL.md` (Workflow 3).
2. Query the data fresh; never hardcode stale numbers.
3. Pick the matching canonical figure (1 decades, 2 authors, 3 language timeline,
   4 authors bubble, 5 length histogram) or compose several as `Fig. 1…5`.
4. Implement/update in `web/components/NatureFigures.tsx` (+ `charts-data.ts` /
   `queries.ts`); keep the red + earth palette, panel letters, PT/EN captions with
   `Fonte:`/`Source:`.
5. QA: `npx tsc --noEmit`, `npm run build`, screenshots at 1440 px and 390 px in both
   languages, zero console/hydration errors, no page overflow.

## W5 — Bilingual site design (PT/EN)

1. Read `references/design.md` and `../aesthetic-science/SKILL.md` (craft floor,
   editorial system).
2. Add all strings to both dictionaries in `web/lib/i18n.ts`; no hardcoded PT/EN text
   in components except proper names/data.
3. Use existing components (`Topbar`, `SearchForm`, `NatureFigures`, chips, buttons)
   before creating new ones; keep copy short.
4. Routes live under `app/[locale]/…`; every internal link uses `localeHref(locale, path)`.
5. QA both `/pt` and `/en` at desktop and mobile; keyboard focus, 44 px touch targets,
   contrast ≥ 4.5:1, `prefers-reduced-motion`.

## W6 — Animated explainer videos

1. Read `references/videos.md` + base `aesthetic-science` Workflow 5.
2. Choose format (9:16 short ~60–120 s or 16:9 ~90–180 s), primary narration language
   and secondary caption language.
3. Script in verbatim caption chunks (3–5 words for primary, 44 px) synced to pauses;
   verify every fact/quote/number against the corpus.
4. Build the HTML/Canvas/SVG project, render frames with headless Chrome or HyperFrames,
   add narration only (no background music; optional subtle non-musical SFX), encode H.264/AAC MP4.
5. QA: 3×3 contact sheet, `ffprobe` specs, captions legible on phone, no watermark,
   red + earth palette, archive credits in end card.

## W7 — References & publishing

1. **References catalogue:** `/pt/referencias` and `/en/referencias` are the full
   catalogue + client-side Pagefind search over every author and source (see
   `referencias.md`); `/busca` redirects there. Verify search, filters and browse.
2. **Corpus export:** after new crawl or imported data, run `npm run export-corpus`
   inside `web/` (rewrites `public/corpus/` — one JSON per document — and
   `data/corpus-stats.json`).
3. **Skill sync:** after editing `skills/`, run `npm run sync-skills` in `web/`
   to refresh `web/public/skills/` (downloads at `/skills/...`) and `lib/install-prompt.ts`.
4. **Publish:** `npx tsc --noEmit`, `npm run build` (static export + HTML stubs +
   Pagefind in `out/`), commit and push to `main` → GitHub Actions deploys GitHub
   Pages at `/marxistAI/`; Vercel mirror builds the same repo without base path.
   Smoke-test `/`, `/pt`, `/en`, `/referencias` (search + filters + browse), reader,
   `/estatisticas`, `/exemplos`, `/skill` and downloads.

## W8 — Interactive teaching (in the user's AI)

1. Ask level (beginner / intermediate / advanced) and goal; pick mode: Explain from zero,
   Socratic, or Study plan / quiz.
2. Search and read the corpus first (`W1` + `W2`).
3. One concept per reply, 3–6 short paragraphs; end with one verification question.
4. Mini-quiz every ~3 exchanges; correct with the exact supporting passage.
5. Link every reading (author, title, year, id, `/obra/{id}`). See `../ensino.md`.

## W9 — Printable & shareable materials (in the user's AI)

1. Pick the piece: folded A5 pamphlet, A3/A4 poster, 4:5 carousel, one-page study sheet
   or vertical HTML5 explainer. One language per piece.
2. Select up to 6 verified excerpts (60–450 chars), choose 1–4 for the pamphlet and 1 for
   the poster; add "Para ler" works from the corpus.
3. Apply the templates in `../materiais.md` (red + earth tokens, Barlow Condensed +
   Source Serif 4 + Inter), credit marxists.org and keep QR links in the piece language.
4. Render with headless Chrome (`--print-to-pdf`, `--screenshot`); deliver PDF + preview
   PNG + standalone HTML; verify every quote and credit with the checklist at the end of
   `../materiais.md`.
5. Optional: publish finished pieces to the site's Examples gallery under
   `web/public/examples/<slug>/` and add an entry to `web/lib/examples.ts`.
