# W9 — Printable & shareable materials (generated in the user's AI)

Pamphlets, posters, carousels and one-page study sheets are produced **inside the AI where
the skill is installed**, using this skill + the `aesthetic-science` base. They are not
built by a page on the MarxistAI site; the site's **Examples** gallery only shows
finished pieces generated this way.

## Core Editorial & Sourcing Rule (Script vs. Final Piece)

- **Grounding in the script, lean copy on the page:** Verify every concept against the
  corpus (W1/W2) and every statistic against official/press sources, and **list the
  book citations and data sources in the approval script** sent to the user.
- **Keep final carousels, videos, and street pamphlets lean and engaging:** Do **NOT**
  paste heavy book quotations or name-drop Marx/Engels/Lenin inside carousels, videos,
  or popular pamphlets (unless the user explicitly requests an academic edition or a
  dedicated quote poster). Use **conversational, Socratic storytelling** rooted in
  everyday worker experience:
  - Concrete analogies & mental tests (*"Imagina que você trabalha numa grande
    empresa..."*, *"Pensa comigo: quando você contrata um encanador..."*, *"Faz o teste
    mental: se os trabalhadores faltam hoje..."*, *"Não estamos falando da padaria da
    esquina..."*, *"Fica a pergunta para você pensar..."*).
  - For empirical street pamphlets and charts, keep concise `FONTES` cleanly in the
    bottom footer.

## Shared design rules

- **Palette:** MarxistAI red + earth tokens (`references/design.md`): `#B3261E` primary
  crimson red (poster cover & back cover ground), `#8A1C1C` deep oxblood (action panels),
  `#FAD6CA` warm blush (two-tone headline emphasis & mono chrome on red), `#F6DDD6` soft
  warm cream (regular body text on red), `#FFFFFF` pure white (bold emphasis on red,
  headline lead, divider rule), `#FFFDF9` warm ivory (inner data pages & contrast cards),
  `#F6EFE6` sand, `#E3D7C8` hairline dividers, `#241C18` espresso ink, `#3A2E27` soft ink,
  `#5A4C43` muted, `#C8583E` terracotta, `#C28E3C` ochre, `#6E7B4B` olive.
- **No Brazilian flag graphics:** Never place Brazilian flag triangles or
  green/yellow/blue flag stripes on MarxistAI pamphlets or posters.
- **Typography (Poster × Pamphlet Fusion):**
  - **Display Headlines:** `Anton` / `Barlow Condensed` 800, ALL CAPS, `line-height: 1.05`
    (prevents Portuguese uppercase accent collision), two-tone emphasis (`#FFFFFF` +
    `#FAD6CA` on crimson; `#241C18` + `#B3261E` on ivory).
  - **Editorial Italic Lead:** `Lora` / `Source Serif 4` Bold Italic (`11.8–13 pt` on A5),
    placed right below a short solid divider bar (`4.5 px × 54 px`).
  - **Body Copy:** `Inter` (`10.2–11.5 pt` on A5). **On crimson red backgrounds**, use
    soft warm cream (`#F6DDD6`) for regular body text and **pure bright white (`#FFFFFF`,
    weight `800`) for bold words** so key numbers and phrases pop cleanly.
  - **Sub-elements & Meta Chrome Legibility Floor:** `Roboto Mono` / `JetBrains Mono`
    uppercase with connecting hairline (`@handle ──── TAG`). Never use microscopic text:
    keep top/bottom bars, source footers, and sub-labels **`>= 9 pt` on A5**, and chart
    axis/value labels **`12.5–14.5 pt`** in Matplotlib figures.
- **Editable Vector PDF Output:** Export charts as **SVG** (`svg.fonttype = "none"`) and
  compile via WeasyPrint so every text block, headline, chart bar, and axis label stays
  100% vector-editable in Canva, Illustrator, Figma, or Acrobat.
- No watermark, no logo over the piece, no AI-generated imagery claiming to be historical,
  and no em/en dashes in social/pamphlet copy.

## 1. Street Pamphlet & Poster Structure (Default W9 Pamphlet/Poster Template)

Fuses the bold **MarxistAI crimson poster aesthetic** (full-bleed red cover/back cover,
chunky condensed uppercase display, short white rule, serif italic lead, legible mono
chrome) with the **Socratic street-outreach organization** (direct worker hooks, numbered
red circular chart badges, period-banded data charts, and crisp action steps):

- **Front / Cover Page (Page 1 — Full-Bleed Crimson `#B3261E`):**
  - Legible mono top bar (`>= 9.5 pt`): `@handle` + thin horizontal rule + topic tag.
  - Massive stacked ALL-CAPS display Socratic question (`Anton` ~`40 pt`, `line-height:
    1.05`) with the punchline line in warm blush (`#FAD6CA`).
  - Short crisp white bar (`4.5 px × 54 px`) + editorial italic serif lead (`Lora` italic
    `13 pt`, `#FFFDF9`).
  - 2 concise conversational paragraphs (`Inter` `11.2 pt`, `#F6DDD6` regular, **`#FFFFFF`
    bold** for key figures/impacts).
  - High-contrast warm ivory (`#FFFDF9`) callout box near the bottom with a bold closing
    Socratic question in primary red (`#B3261E`).
  - Legible mono bottom bar (`9 pt`) with `VIRE A PÁGINA` and `WAPSYED.GITHUB.IO/MARXISTAI`.
- **Inner Data / Chart Pages (Pages 2–3 in a 4-page pamphlet, or back of a 2-page flyer — Warm Ivory `#FFFDF9`):**
  - Legible mono top bar + two-tone ALL-CAPS section headline (`#241C18` + `#B3261E`) +
    short crimson divider bar (`4 px × 48 px`).
  - Vector **SVG** Matplotlib bar/line charts introduced by **numbered red circular badges
    (`1`, `2`, `3`)**, with **period header bands** above the plot (e.g., `ESTATAL` in
    olive `#6E7B4B` vs `PRIVATIZADA` in primary red `#B3261E`), exact value labels above
    every bar/point, and large bold ticks (`12.5–14.5 pt`).
  - Clean horizontal-rule editorial stat rows (`align-items: flex-start`, big `Anton`
    crimson number on the left + `10.2 pt` `Inter` explanation on the right) when pairing a
    chart with 3 key breakdowns.
  - Legible `FONTES` footer (`>= 9 pt`) and bold condensed closing slogan + page number.
- **Back Cover (Page 4 in a 4-page pamphlet — Full-Bleed Crimson `#B3261E`):**
  - Mirrors Page 1 for visual symmetry: mono top bar, stacked ALL-CAPS Socratic headline
    (`FAZ O TESTE: QUEM GANHA COM ISSO?`), short white bar, italic serif lead.
  - Two side-by-side high-contrast warm ivory (`#FFFDF9`) stat cards contrasting profit/price
    against public impact.
  - Conversational punchline paragraph (`#F6DDD6` regular + **`#FFFFFF` bold**) + dark
    oxblood (`#8A1C1C`) `O QUE VOCÊ PODE FAZER AGORA` action box (`#F6DDD6` + `#FFFFFF`
    bold items) + mono bottom bar.
- **Imposition options:** 4 sequential A5 pages (default for editable PDF / screen reading
  / booklet printing) or 2-up A4 landscape sheets for direct duplex cutting/folding.

## 2. Poster A3/A4 (portrait or landscape)

- Follows the exact same crimson poster aesthetic: full-bleed `#B3261E` (or warm ivory
  `#FFFDF9` for data-heavy posters), massive `Anton` two-tone ALL-CAPS headline, short
  divider bar, `Lora` italic lead, 1 focal vector SVG chart or punchy stat pair, `#FFFFFF`
  bold emphasis on red, and `>= 9 pt` legible `FONTES` footer (zero flag motifs).

## 3. Carousel 4:5 (6 slides) — Mandatory Script Approval & Register Choice

- **Step 1 — Register choice (clickable options):** Before drafting the carousel script,
  ask the user via clickable options which tone/register they want:
  - **Mais didático / socrático (padrão para trabalhadores):** lean, conversational
    progression using everyday analogies and mental tests (no heavy book quotes inside
    the slides; sources/citations listed only in the approval script).
  - **Mais acadêmico / documental:** analytical framing with explicit citations when
    requested.
- **Step 2 — Send script first and wait for approval:** Present the complete slide-by-slide
  script (including a compact `Fontes / Referências` block at the bottom of the script for
  verification) and wait for explicit approval BEFORE rendering PNGs or PDFs.
- **Step 3 — Render:** 1080 × 1350 px (or 2× HD) per slide, red + earth palette, crisp
  mobile legibility (`>= 28 px` body), zero book-quote clutter.

## 4. One-page study sheet (A4 portrait)

- 1 page: title, concise framing, 3–5 verified key points/passages, reading path, 3 quiz
  questions with an answer key in a footer column, sources and site link.

## 5. Animated vertical explainer (9:16)

- **Mandatory script first:** Always present the act-by-act narration + visual + SFX
  script (in the lean, conversational, Socratic style with concrete analogies and zero
  heavy book quotes on screen; sources listed only in the script notes) and wait for
  explicit user approval before generating TTS, illustrations, or video frames.
- **No background music:** narrate only — never add a music bed, score, synth, song or
  soundtrack to any video (W6/W9/W10). Optional subtle non-musical SFX are allowed.

## 6. Graphical Abstracts & Editorial Workflow Illustrations (16:9, 4K PNG, PT & EN)

- **Two supported visual modes:**
  1. **Warm-Ivory Editorial Narrative (default for public communication):** ink-and-watercolor editorial style on `#FFFDF9`, warm earth + MarxistAI crimson (`#B3261E`) accents, 3-stage flow (everyday issue → AI + auditable archive → organizing kit in streets & social media).
  2. **Conceptual Scientific Style (*Nature News & Views* override):** pure white `#FFFFFF` background, **zero human characters**, clean lettered panels (`a`, `b`, `c`), conceptual icons/diagrams/curves only, inheriting `aesthetic-science`.
- **High-resolution delivery:** Always deliver as a lossless **4K UHD PNG (`3840 × 2160 px`, 300 DPI)** using Lanczos upscaling + subtle unsharp mask (`radius=1.1, percent=65, threshold=2`), visually verified so every PT or EN label is 100% spotless with zero brand watermarks.
- **Bilingual parity:** Support 1-click translation between Portuguese (`PT-BR`) and English (`EN`) while preserving exact layout, icons, and illustration style.

## Checklist before delivering

- [ ] Script approved by the user before rendering (mandatory for carousels and videos).
- [ ] Sources/citations verified in the script; final slides/videos/pamphlets kept lean,
      Socratic, and free of unrequested book quotes.
- [ ] Crimson poster cover/back cover (`#B3261E`, `#F6DDD6` body + `#FFFFFF` bold) + warm
      ivory data pages (`#FFFDF9`), zero Brazilian flag motifs, no sub-element below `9 pt`.
- [ ] Charts embedded as editable vector SVGs (`svg.fonttype = "none"`), compiled to
      editable PDF, and visually inspected via contact sheet PNG.
