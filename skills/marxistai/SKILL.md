---
name: marxistai
description: "Use when working with the MarxistAI archive — Marx, Engels and Lenin in Portuguese and English: searching the corpus, close reading and citing works, comparative synthesis, Gapminder/World Bank-style social statistics figures in Nature editorial style, the bilingual PT/EN site design, animated explainer videos, printable pamphlets/posters, or building a complete auditable 'Kit para Militar' (theoretical dossier, carousel, video, Canva-editable pamphlet + worker approach script, poster, and street/social/WhatsApp action plan). Builds on the bundled aesthetic-science skill as its visual, editorial and video base."
metadata:
  version: 0.1.7
  base: aesthetic-science
---

# MarxistAI — Archive Research, Figures, Campaign Kits & Bilingual Site Skill

Skill for agents working with the **MarxistAI** corpus and site: the works of
Karl Marx, Friedrich Engels and V. I. Lenin in **Portuguese and English**
(collected from marxists.org), plus reference texts from collectives and
organizations in English, and end-to-end auditable militant communication kits.

## Visual & production base — read this first

This skill **extends** the bundled `aesthetic-science` skill. For anything
visual — charts, editorial layouts, illustrations, carousels, video, slides,
posters — load and follow:

- `../aesthetic-science/SKILL.md` (relative to this skill folder)
- Its plates in `../aesthetic-science/references/References Nature/`
- Its chart/theme scripts in `../aesthetic-science/scripts/` and `assets/`

Where this skill and `aesthetic-science` differ, **this skill wins for
MarxistAI work**:

| Topic | Aesthetic Science default | MarxistAI override |
| --- | --- | --- |
| Palette | Crimson + navy + sky/blue | **Red + earth tones** (see `references/design.md`) |
| Copy | Editorial English | **Portuguese + English**, always short |
| Figures | Scientific paper figures | **5 social-statistics figures** (Gapminder / World Bank style) |
| Video captions | English / PT-BR bilingual | **PT + EN** (or PT-only when requested), concise verbatim captions |
| Scope | General science | Marx, Engels, Lenin, archive data, collectives & campaign kits |

Absolute rules inherited from the base: never brand or watermark outputs,
never fabricate data or citations, verify every deliverable, respect
`prefers-reduced-motion`, and keep 4.5:1 contrast.

## First-Interaction Menu (Always Clickable)

Whenever starting a new topic or open-ended MarxistAI session, **lead with a
clickable menu** (`ask_question`) placing **"Criar um kit para militar"** first:

1. **Criar um kit para militar (completo, passo a passo)** (`W10`) — auditable
   Marxist/anti-capitalist dossier + carousel + animated video + Canva-editable
   pamphlet + worker approach script + poster + street/social/WhatsApp action plan.
2. **Criar uma peça específica** (`W6` / `W9`) — carousel, video, pamphlet, or poster.
3. **Pesquisar e sintetizar obras do acervo** (`W1`–`W3`) — Marx, Engels, Lenin.
4. **Estudar conceito, checar fake news ou montar aula/quiz** (`W8`).

## The archive at a glance

- **Site:** https://wapsyed.github.io/marxistAI/ (GitHub Pages; Vercel mirror at https://marxistai.vercel.app) — Portuguese routes under `/pt`, English under `/en`; `/` redirects to `/pt`.
- **Corpus:** 22,272 documents, 21.1 million words, 2 languages (PT + EN), authors `marx`, `engels`, `marx-engels`, `lenin`, plus a small `unknown` bucket (check `web/data/corpus-stats.json` for current numbers — never quote stale figures).
- **Stack:** local SQLite (`data/db/mia.db`, FTS5) → `npm run export-corpus` → static files per document + `data/corpus-stats.json`; Next.js 16 static export (`output: 'export'`) + Pagefind client-side search in `web/`; deployed to GitHub Pages by GitHub Actions and mirrored on Vercel.
- **No chat / no RAG:** answers are produced by the agent using search, reading and citations — there is no chat endpoint or embeddings pipeline.

## Workflows

| Code | Workflow | Playbook |
| --- | --- | --- |
| `W10` | **Kit para Militar (Campanha Completa & Auditável)** — dossiê marxista rastreável, carrossel, vídeo, panfleto editável + roteiro de abordagem na rua, cartaz e plano de ação (rua, redes, collab e WhatsApp) | `references/kit_militar.md` |
| `W1` | **Corpus search & retrieval** — full-text search, filters, passages | `references/workflows.md#w1` |
| `W2` | **Close reading & citation** — open a work, cite it, verify quotes | `references/workflows.md#w2` |
| `W3` | **Comparative synthesis** — themes across authors and languages | `references/workflows.md#w3` |
| `W4` | **Social-statistics figures** — 5 Gapminder/World Bank-style Nature figures | `references/figuras.md` |
| `W5` | **Bilingual site design (PT/EN)** — pages, tokens, concise copy | `references/design.md` |
| `W6` | **Animated explainer videos** — 9:16 and 16:9, Mode 5E Cartaz Cinético Construtivista (default) / 5F Tech Editorial Figma+Manim / 5D Vox collage / 5C / 5B / 5A | `references/videos.md` |
| `W7` | **References & publishing** — full catalogue/search, sources, export & deploy | `references/referencias.md` |
| `W8` | **Interactive teaching** — explain from zero, Socratic mode, study plan & quizzes (in the user's AI, not on the site) | `references/ensino.md` |
| `W9` | **Printable & shareable materials** — Canva-editable street pamphlets, posters, 4:5 carousels, one-page study sheets, vertical explainers, 4K PT/EN graphical abstracts | `references/materiais.md` |

## Universal rules

1. **Truth from the corpus & official data (100% auditable & traceable).** Every
   factual claim comes from a verified corpus row (`documents` / marxists.org) or
   official/press data sources. Never invent quotations, dates, or statistics. In
   `W10` kits, always include an explicit **Tabela de Rastreabilidade** linking every
   claim to its verified work/source, date, and URL.
2. **Two languages, one archive.** UI copy exists in PT and EN; document text stays in
   its original language. When translating a passage, label it as a translation.
3. **Short copy.** Headlines, labels and captions are concise in both languages. No
   filler paragraphs, no marketing jargon, no numbered kickers, no em/en dashes in
   social or street copy.
4. **Red + earth visual world (no Brazilian flag).** Use the MarxistAI crimson poster
   (`#B3261E`, `#F6DDD6` body + `#FFFFFF` bold words on red) + warm ivory (`#FFFDF9`)
   data pages in `references/design.md` and `references/materiais.md`; never add
   Brazilian flag triangles or green/yellow/blue stripes, and keep all sub-elements
   `>= 9 pt` on A5.
5. **Credit the archive & deliver editable vectors.** Keep source attribution visible
   in readers, dossiers, figures, and pamphlet footers. Export pamphlet/poster charts
   as SVG (`svg.fonttype = "none"`) so PDFs open 100% editable in Canva.
6. **Verify before delivering.** Run `tsc`, `next build`, desktop + mobile QA in both
   `/pt` and `/en`, and visually inspect every PDF/carousel/video via contact sheet
   before delivery.
7. **Interactive clickable options.** Whenever asking the user to choose a workflow,
   level, topic, format, video mode, register, language, or quiz answer, ALWAYS present
   native clickable multiple-choice options (e.g., via `ask_question`) with 2–5 concise
   choices instead of a plain-text list.
8. **Script approval & lean didactic style (carousels, videos & street materials).**
   NEVER render a 4:5 carousel (`W9`) or animated explainer video (`W6`/`W9`/`W10`)
   before sending the complete slide-by-slide / scene-by-scene script and getting
   explicit user approval.
   - **Sources live in the dossier/script, NOT pasted as heavy book quotes in popular
     slides/videos/pamphlets:** keep final outreach pieces lean, conversational, and
     Socratic for everyday workers.
   - **Street-outreach pedagogy (`W10`):** Whenever delivering a pamphlet, include a
     respectful **Roteiro de Abordagem ao Trabalhador** built on active listening,
     everyday hooks, autonomy ("decida com base em fatos e evidências"), live chart
     reading with the pamphlet in hand, and non-condescending media/science literacy
     against fake news.
9. **No background music in videos.** Every video (`W6` / `W9` / `W10`) uses **voice
   narration only** — never add a music bed, score, synth arpeggio, song or soundtrack.
   Optional subtle non-musical sound effects are allowed, but this rule overrides any
   music/score defaults from `aesthetic-science`.

## Files in this skill

- `../INSTALL_PROMPT.md` — copy-paste prompt for any AI to install/load this skill from GitHub (public repo) with the site mirror as fallback.
- `references/kit_militar.md` — **W10 Kit para Militar** (first clickable option, traceability ledger, 7 guided steps, worker street-approach playbook, and street/social/collab/WhatsApp action plan).
- `references/corpus.md` — schema, collections, authors, search (SQLite + static export + Pagefind), routes.
- `references/citacao.md` — citation formats and verification rules.
- `references/figuras.md` — the 5 figures, data queries, encodings, captions, palette.
- `references/design.md` — tokens, typography, components, bilingual copy, accessibility.
- `references/videos.md` — animated explainers (9:16 & 16:9), Mode 5E Cartaz Cinético Construtivista (default) / 5F / 5D / 5C / 5B / 5A, captions, narration, QA.
- `references/referencias.md` — the `/referencias` catalogue (all authors and sources), corpus export and publishing.
- `references/ensino.md` — W8 interactive teaching playbooks (modes, rhythm, rules).
- `references/materiais.md` — W9 street pamphlets, posters, carousels, study sheets and vertical explainer specs.
- `references/workflows.md` — step-by-step checklists for W1–W9 (plus W10 in `kit_militar.md`).
