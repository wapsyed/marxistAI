# W9 — Printable & shareable materials (generated in the user's AI)

Pamphlets, posters, carousels and one-page study sheets are produced **inside the AI where
the skill is installed**, using this skill + the `aesthetic-science` base. They are not
built by a page on the MarxistAI site; the site's **Examples** gallery only shows
finished pieces generated this way.

Every piece must be grounded in verified corpus passages: search (W1), read the exact row
(W2), quote verbatim, keep credits (`source_info`, marxists.org URL) and label
translations. Never invent quotations or statistics.

## Shared design rules

- **Palette:** red + earth tokens (`references/design.md`): `#FFFDF9` warm white,
  `#F6EFE6` sand, `#EADCCB` clay, `#241C18` espresso ink, `#6B5D53` muted, `#B3261E`
  primary red, `#8A1C1C` oxblood, `#C8583E` terracotta, `#C28E3C` ochre, `#6E7B4B` olive,
  `#5A4636` umber.
- **Type:** Barlow Condensed 700/800 for display (uppercase), Source Serif 4 for quote
  bodies, Inter for text/labels, JetBrains Mono for ids, years and small labels.
- **One language per piece** (PT or EN) unless the user asks for a bilingual edition.
- **Short copy:** headline + one-line call + 1–4 quotes + "Para ler / To read" + credits.
- **Mandatory credits** on back cover/footer: source works, "Marxists Internet Archive",
  site link (wapsyed.github.io/marxistAI), and a note that translations may be copyrighted.
- No watermark, no logo over the piece, no AI-generated imagery claiming to be historical.
- Deliver: print-ready **PDF** (A5/A4/A3 exact page size) + preview **PNG** + standalone
  HTML source. Render with headless Chrome (`--print-to-pdf`, `--screenshot`), with
  `@page { size: …; margin: 0 }` and print CSS.

## 1. Folded A5 pamphlet (4 pages on 2 A4 landscape sheets)

- **Imposition:** sheet 1 (outside): back cover (left) + front cover (right); sheet 2
  (inside): inner-left + inner-right. Print A4 landscape, double-sided, flip on short
  edge, fold in half → A5 booklet.
- **Pages:**
  1. **Cover:** theme kicker, big title, one-line call, one short verified quote,
     author/work, "Marxists Internet Archive" mark subtle in the footer.
  2. **Inner left:** 2 verified excerpts, each with a short heading and author/work/year.
  3. **Inner right:** 1–2 excerpts + **"Para ler"** with 3 works from the corpus (title,
     author, year, site link).
  4. **Back cover:** credits/sources, QR code to a work on the site, optional free footer
     (organization, date, venue, contact — max 160 characters).
- **Variants:** *Editorial* (sand/cream cover with red kicker and large ink title; light
  interior) and *Red* (red cover with white Barlow Condensed; cream interior).
- Excerpts: 60–450 characters, verbatim; up to 6 candidates, pick 1–4.

## 2. Poster A3/A4 (portrait or landscape)

- One verified excerpt + author + work + year + site/credit line; optional QR code to
  `https://wapsyed.github.io/marxistAI/{pt|en}/obra/{id}`.
- **3 typographic templates (no portraits):**
  1. **Editorial light** — warm white/sand canvas, oversized Source Serif quote, red
     rules, Barlow Condensed author line.
  2. **Red field** — `#B3261E` background, white Barlow Condensed headline/quote, cream
     footer strip with credits and QR.
  3. **Split block** — top 2/3 quote on sand, bottom 1/3 espresso panel with author,
     work, QR and site link.
- QR content follows the piece's language; keep a 12 mm quiet zone; verify it opens
  `/obra/{id}`.

## 3. Carousel 4:5 (6 slides)

- 1080 × 1350 px per slide, same palette; slide 1 cover (title + one-line hook), slides
  2–5 one idea each with a verified quote + source, slide 6 recap + reading call-to-action
  + credits. Short caption for posting; keep slide text legible on mobile (≥ 28 px body).
- Deliver 6 PNGs + a combined PDF or zip.

## 4. One-page study sheet (A4 portrait)

- 1 page: title, 1-paragraph framing (original synthesis, no long verbatim copying),
  3–5 verified quotes with citations, a 3–5 step reading path, 3 quiz questions with an
  answer key in a footer column, sources and site link.
- Print-safe margins ≥ 14 mm, text ≥ 9.5 pt, no orphan headings.

## 5. Animated vertical explainer (9:16)

- Follow `references/videos.md` and `aesthetic-science` Workflow 5. When ffmpeg/TTS are
  not available, deliver a self-contained HTML5/Canvas stage (1080 × 1920 aspect) with
  timed scenes, verbatim PT/EN captions (44 px primary + 24 px secondary), optional
  browser speech synthesis, and a poster PNG. Never fake narration or claim audio exists
  when it does not.

## Checklist before delivering

- [ ] Every quote found verbatim in a `documents` row; citations have author, title, year/n.d., id and URL.
- [ ] One language per piece; credits and "Marxists Internet Archive" present.
- [ ] Page sizes exact (A5/A4/A3/1080×1350); PDFs generated; preview PNGs captured.
- [ ] QR (if used) points to the right work and language.
- [ ] Red + earth tokens only; typography consistent; no watermark.
- [ ] Files named kebab-case under `web/public/examples/<slug>/` when published in the gallery.
