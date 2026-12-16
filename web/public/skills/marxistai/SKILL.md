---
name: marxistai
description: "Use when working with the MarxistAI archive — Marx, Engels and Lenin in Portuguese and English: searching the corpus, close reading and citing works, comparative synthesis, Gapminder/World Bank-style social statistics figures in Nature editorial style, the bilingual PT/EN site design, animated explainer videos, or reference texts from collectives and organizations. Builds on the bundled aesthetic-science skill as its visual, editorial and video base."
metadata:
  version: 0.1.0
  base: aesthetic-science
---

# MarxistAI — Archive Research, Figures & Bilingual Site Skill

Skill for agents working with the **MarxistAI** corpus and site: the works of
Karl Marx, Friedrich Engels and V. I. Lenin in **Portuguese and English**
(collected from marxists.org), plus reference texts from collectives and
organizations in English.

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
| Video captions | English / PT-BR bilingual | **PT + EN**, concise verbatim captions |
| Scope | General science | Marx, Engels, Lenin, archive data, collectives |

Absolute rules inherited from the base: never brand or watermark outputs,
never fabricate data or citations, verify every deliverable, respect
`prefers-reduced-motion`, and keep 4.5:1 contrast.

## The archive at a glance

- **Site:** https://wapsyed.github.io/marxistAI/ (GitHub Pages; Vercel mirror at https://marxistai.vercel.app) — Portuguese routes under `/pt`, English under `/en`; `/` redirects to `/pt`.
- **Corpus:** 22,272 documents, 21.1 million words, 2 languages (PT + EN), authors `marx`, `engels`, `marx-engels`, `lenin`, plus a small `unknown` bucket (check `web/data/corpus-stats.json` for current numbers — never quote stale figures).
- **Stack:** local SQLite (`data/db/mia.db`, FTS5) → `npm run export-corpus` → static files per document + `data/corpus-stats.json`; Next.js 16 static export (`output: 'export'`) + Pagefind client-side search in `web/`; deployed to GitHub Pages by GitHub Actions and mirrored on Vercel.
- **No chat / no RAG:** answers are produced by the agent using search, reading and citations — there is no chat endpoint or embeddings pipeline.

There is no RAG chat on MarxistAI. Retrieval, reading and citation happen through the
workflows below (SQL, the site, or the archive's own pages).

## Workflows

| Code | Workflow | Playbook |
| --- | --- | --- |
| `W1` | **Corpus search & retrieval** — full-text search, filters, passages | `references/workflows.md#w1` |
| `W2` | **Close reading & citation** — open a work, cite it, verify quotes | `references/workflows.md#w2` |
| `W3` | **Comparative synthesis** — themes across authors and languages | `references/workflows.md#w3` |
| `W4` | **Social-statistics figures** — 5 Gapminder/World Bank-style Nature figures | `references/figuras.md` |
| `W5` | **Bilingual site design (PT/EN)** — pages, tokens, concise copy | `references/design.md` |
| `W6` | **Animated explainer videos** — 9:16 and 16:9, PT/EN captions | `references/videos.md` |
| `W7` | **References & publishing** — full catalogue/search, sources, export & deploy | `references/referencias.md` |
| `W8` | **Interactive teaching** — explain from zero, Socratic mode, study plan & quizzes (in the user's AI, not on the site) | `references/ensino.md` |
| `W9` | **Printable & shareable materials** — folded A5 pamphlet, A3/A4 poster, 4:5 carousel, one-page study sheet, vertical explainer (generated in the user's AI) | `references/materiais.md` |

## Universal rules

1. **Truth from the corpus.** Every factual claim about a work comes from a row in
   `documents` (or a verified marxists.org page). Cite author, title, year when known,
   and the URL/id. Never invent quotations, dates, chapter titles or page numbers.
2. **Two languages, one archive.** UI copy exists in PT and EN; document text stays in
   its original language. When translating a passage, label it as a translation.
3. **Short copy.** Headlines, labels and captions are concise in both languages. No
   filler paragraphs, no marketing jargon, no numbered kickers.
4. **Red + earth visual world.** Use only the tokens in `references/design.md` for
   MarxistAI pages and figures; fall back to `aesthetic-science` only for layout,
   typography and workflow structure.
5. **Credit the archive.** Keep source attribution (`source_info`, marxists.org URL)
   visible in readers, figures and exports. Many translations are copyrighted; do not
   redistribute the raw dump.
6. **Verify before delivering.** Run `tsc`, `next build`, desktop + mobile QA in both
   `/pt` and `/en`, and check every figure's numbers against the database.

## Files in this skill

- `../INSTALL_PROMPT.md` — copy-paste prompt for any AI to install/load this skill from GitHub (public repo) with the site mirror as fallback.
- `references/corpus.md` — schema, collections, authors, search (SQLite + static export + Pagefind), routes.
- `references/citacao.md` — citation formats and verification rules.
- `references/figuras.md` — the 5 figures, data queries, encodings, captions, palette.
- `references/design.md` — tokens, typography, components, bilingual copy, accessibility.
- `references/videos.md` — animated explainers (9:16 & 16:9), captions, narration, QA.
- `references/referencias.md` — the `/referencias` catalogue (all authors and sources), corpus export and publishing.
- `references/ensino.md` — W8 interactive teaching playbooks (modes, rhythm, rules).
- `references/materiais.md` — W9 pamphlets, posters, carousels, study sheets and vertical explainer specs.
- `references/workflows.md` — step-by-step checklists for W1–W9.
