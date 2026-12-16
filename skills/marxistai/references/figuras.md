# Figures — Gapminder / World Bank social statistics in Nature style

Load `../aesthetic-science/SKILL.md` (Workflow 3, charts) for the general editorial
chart system. This file defines the **five canonical MarxistAI figures**, their data
contracts, encodings and red + earth palette. Never invent values: query the database
at build/run time (`web/lib/queries.ts`, `web/lib/charts-data.ts`) or offline SQLite.

## Visual rules (Nature × social statistics)

- **White canvas**, thin left/bottom axes only, outward ticks, light hairline gridlines,
  no top/right spines, no 3D, no gradients, no shadows.
- **Direct labels**: values on/next to bars, category names beside rows, annotated peak
  and median. Legends only when colour encodes a series (languages, authors).
- **Panel letters** `a`, `b`, `c` in bold lowercase; caption below:
  `Fig. n | Título. Explicação curta.` + `Fonte: Marxists Internet Archive · …` (PT/EN).
- **Text sizes**: SVG tick ≈ 11 px in viewBox units, category ≈ 11.5 px, annotation
  ≈ 10.5 px (halo stroke for legibility); HTML labels 10–12.5 px.
- **Every figure is responsive**: compact mobile variant for the bubble chart; charts
  never cause horizontal page scroll (wide SVG only inside its own contained scroll).
- **Numbers**: pt-BR grouping (`6.459`, `13,3 mi`) vs en-US (`6,459`, `13.3M`); one
  locale formatter per page (`formatNumberLocale`, `compactNumber`).
- **Accessibility**: `<figure>` + caption, `role="img"` + `aria-label`, colour never
  the only carrier (labels/positions/legend names), contrast ≥ 4.5:1 for text.

## Red + earth chart palette

| Role | Hex |
| --- | --- |
| Primary red (Marx, peaks, highlights) | `#B3261E` |
| Oxblood (links, dark accent) | `#8A1C1C` |
| Terracotta (Marx & Engels, PT series) | `#C8583E` |
| Coral | `#DD7A5F` |
| Ochre (Engels; secondary bars) | `#C28E3C` |
| Olive (Lenin) | `#6E7B4B` |
| Umber (EN series, medians) | `#5A4636` |
| Taupe (unknown) | `#A6968A` |
| Gridlines | `#EFE6DA` |
| Ink / muted | `#241C18` / `#6B5D53` |

Author colour mapping is fixed in `web/lib/format.ts` (`AUTHOR_COLORS`).

## Fig. 1 — Documents by decade (World Bank-style time series)

- **Data:** `SELECT (year/10)*10 decade, count(*) FROM documents WHERE year BETWEEN 1800 AND 2009 GROUP BY 1` — fill all decades 1800–2000 (zeros included).
- **Encoding:** vertical columns, 1800–2000, one colour terracotta; peak decade red with
  direct value above bar; x labels every 50 years (1800, 1850, 1900, 1950, 2000).
- **Caption PT:** `Fig. 1 | Documentos por década. Documentos publicados por década, de 1800 a 2000. Pico em {década}: {n} documentos.`
- **Caption EN:** `Fig. 1 | Documents by decade. Documents published per decade, 1800 to 2000. Peak in {decade}: {n} documents.`
- **Home compact:** same chart as panel `b` beside authors (panel `a`), figure caption
  without title.

## Fig. 2 — Documents by author (ranking)

- **Data:** `SELECT author, count(*) n, sum(word_count) w FROM documents GROUP BY author ORDER BY n DESC`.
- **Encoding:** horizontal bars sorted by count, one fixed colour per author, direct
  label `1.937 · 37% · 4,9 mi palavras` (EN: `1,937 · 37% · 4.9M words`), share
  computed over all documents. Full-width figure, bars max-width ≈ 900 px.
- **Caption PT:** `Participação de cada autor no total de documentos.`
- **Caption EN:** `Share of each author in total documents.`

## Fig. 3 — Language over time (stacked social timeline)

- **Data:** `SELECT (year/10)*10 decade, lang, count(*) FROM documents WHERE year BETWEEN 1800 AND 2009 GROUP BY 1,2`.
- **Encoding:** stacked columns per decade; EN umber (bottom), PT terracotta (top);
  legend with document count and share per language; x labels every 50 years.
- **Caption PT:** `Fig. 3 | Idioma ao longo do tempo. Documentos por década, separados entre inglês e português.`
- **Caption EN:** `Fig. 3 | Language over time. Documents per decade, split between English and Portuguese.`

## Fig. 4 — Authors over time (Gapminder bubble chart)

- **Data:** per author — `count(*)` documents, `sum(word_count)` words, `avg(year) FILTER (WHERE year BETWEEN 1800 AND 2009)` average year. Exclude the residual `unknown` bucket.
- **Encoding:** x = average year of works (domain padded to whole years, ~10-year
  ticks), y = documents (0 to next 500), bubble area ∝ total words
  (`r = base + k·√(words/maxWords)`), colour = author, white 1.5px stroke.
- **Labels:** two lines beside each bubble — author short name + count; placement tries
  top → right → left → bottom and rejects collisions with other bubbles and labels.
- **Responsive:** desktop SVG `viewBox 720×330`; mobile compact SVG `360×282` with
  reduced radius/type and fewer x ticks (CSS toggles `.only-desktop` / `.only-mobile`).
- **Caption PT:** `Fig. 4 | Autores no tempo. Cada bolha é um autor: ano médio das obras (eixo x), documentos (eixo y) e total de palavras (área da bolha).`
- **Caption EN:** `Fig. 4 | Authors over time. Each bubble is an author: average year of works (x), documents (y) and total words (bubble area).`

## Fig. 5 — Length of works (histogram + median)

- **Data:** buckets 1–8: `<500`, `500–1 mil`, `1–2 mil`, `2–5 mil`, `5–10 mil`, `10–20 mil`, `20–50 mil`, `50 mil+` words; median via `percentile_cont(0.5)`.
- **Encoding:** vertical bars, modal bin red / others ochre, direct count above every
  bar (hide zero bars), bin labels under a continuous baseline; median stated in the
  caption.
- **Caption PT:** `Fig. 5 | Extensão das obras. Documentos por faixa de palavras; mediana de {n} palavras.`
- **Caption EN:** `Fig. 5 | Length of works. Documents per word-count bin; median of {n} words.`

## Static export (when the user asks for PNG/PDF instead of the live SVG)

Use `aesthetic-science` Workflow 3: deliver 600 DPI PNG + runnable Python (`matplotlib`)
and R (`ggplot2`) with data embedded. Override its palette with the red + earth values
above and keep the same five-figure contracts, captions and `n`/source lines. Do not
paste a chart without first computing its numbers from the database.

## Implementation map

- `web/components/NatureFigures.tsx` — all five figures + home compact figure.
- `web/lib/queries.ts` — `getCorpusStats`, `getDecadeLang`, `getTopWorks`.
- `web/lib/charts-data.ts` — `getHistogramData`, `getBubbleStats`.
- After changing any figure: `npx tsc --noEmit`, `npm run build`, verify desktop +
  mobile in `/pt/estatisticas` and `/en/estatisticas`; there must be no hydration error,
  no console error and no page-level horizontal overflow.
