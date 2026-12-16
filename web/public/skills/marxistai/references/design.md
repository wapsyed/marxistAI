# Editorial design system — red + earth, bilingual PT/EN

The layout, typography and craft floor come from `../aesthetic-science/SKILL.md`; this
file records the MarxistAI overrides that live in `web/app/globals.css`.

## Colour tokens

| Token | Hex | Use |
| --- | --- | --- |
| `--bg` | `#FFFDF9` | Warm page background |
| `--white` | `#FFFFFF` | Cards, figures, inputs |
| `--sand` | `#F6EFE6` | Panels, search bar, footer, chat-free bands |
| `--clay` | `#EADCCB` | Strong tint borders |
| `--line` | `#E3D7C8` | Hairlines, card borders |
| `--line-strong` | `#CDBFAE` | Input borders, controls |
| `--ink` | `#241C18` | Primary text (espresso) |
| `--ink-soft` | `#3A2E27` | Secondary text |
| `--muted` | `#6B5D53` | Labels, captions (≥ 4.5:1 on bg/sand) |
| `--red` | `#B3261E` | Primary actions, accents, peaks |
| `--red-dk` | `#8A1C1C` | Link text, hover, oxblood |
| `--red-soft` / `--red-line` | `#F7E4DF` / `#E9BFB6` | Soft red chips/citations |
| `--terra` | `#C8583E` | Terracotta (Marx & Engels, PT series) |
| `--coral` / `--ochre` | `#DD7A5F` / `#C28E3C` | Chart accents, Engels |
| `--olive` | `#6E7B4B` | Lenin, semantic “ready” states |
| `--umber` | `#5A4636` | EN series, medians |
| `--coffee` | `#2B1D18` | Dark band (skill CTA) |

Never use the old crimson + navy Aesthetic Science tokens on MarxistAI surfaces;
never introduce pure black (`#000`) or cool grey text.

## Typography

- **Display:** Barlow Condensed 700/800, uppercase, tight 0.95–1.0 line-height;
  hero `clamp(54px, 8vw, 98px)`, page title `clamp(42px, 5.2vw, 64px)`, section
  `clamp(28px, 3.4vw, 40px)`.
- **Body/UI:** Inter 400–700, 15 px base; lede 15.5–17.5 px; caption 11–12.5 px.
- **Data/meta:** JetBrains Mono for ids, numbers, dates, small uppercase labels —
  never as decorative costume for paragraphs.
- **Reader:** Source Serif 4, 19 px / 1.72 line-height, measure ≤ 740 px.
- Measure 65–75 ch for prose; headings balanced; no negative tracking beyond -0.02 em.

## Layout & components

- Max width `1180px`, gutter 24 px (16 px mobile). Sticky top bar:
  brand mark (red 7×22 bar) + wordmark, five tabs (`Início`, `Referências`,
  `Estatísticas`, `Exemplos`, `Skill`), `PT | EN` switch, `marxists.org` button.
  `/busca` is legacy and redirects to `/referencias`.
- Below 760 px the top bar wraps: brand + language switch on row 1, tabs on row 2;
  touch targets ≥ 44 px; no page-level horizontal scroll.
- Cards: 1 px `--line` border, 4 px radius, no one-sided accent bars, no hard offset
  shadows, one soft hover lift (`translateY(-2px)` + `0 12px 26px rgba(43,29,24,.09)`).
- Buttons: 42 px min height (44 px on mobile), 2 px radius, red primary; focus ring
  `2px solid var(--red)` or 3 px red glow on inputs.
- Empty states: sand panel, short title, one sentence, one or two actions.
- No kickers/eyebrows, no numbered section labels (`01 · …`), no hero-metric cards,
  no decorative gradients, grids or blur.

## Bilingual rules (PT + EN)

- Routes: `/pt/...` and `/en/...`; `/` redirects to `/pt`. All UI strings live in
  `web/lib/i18n.ts` (`Dict` type and both dictionaries must stay in sync).
- Keep the same pathname when switching language; preserve search params via the
  topbar switch (`onClick` re-attaches `window.location.search`).
- Document text stays in its original language; titles are not translated.
- `<html lang>` is synchronised on the client (`LangSync`); metadata alternates exist
  (`pt-BR`, `en`). Numbers: `pt-BR` vs `en-US`; dates/years "s.d." vs "n.d.".
- Copy style: short, declarative, no filler. Headline + one lede sentence + labels;
  buttons are verbs; captions explain the encoding and give `n`/source.

## Page map (current)

| Route | Content |
| --- | --- |
| `/[locale]` | Hero, search, 4 archive KPIs, Gapminder preview (2022, interactive), 6 featured works, author list, dark “Use a skill” band, references teaser |
| `/[locale]/referencias` | Full catalogue + Pagefind full-text search, filters (author, source, language, collection, year), highlighted snippets, pagination, suggestion chips, external reading cards |
| `/[locale]/obra/?id=[id]` | Reader: title, metadata chips, Source & credits card, details card, related works (legacy `/[locale]/obra/[id]` redirects) |
| `/[locale]/estatisticas` | 4 world KPIs + 7 socioeconomic figures (3 interactive bubble charts; static lines/small multiples/bars) + “Para ler mais” cards + sources & method |
| `/[locale]/skill` | Skill guide: install prompt, workflows, downloads, collapsible “Sobre o acervo” (5 bibliographic figures) |
| `/[locale]/exemplos`, `/en/examples` | Gallery of pieces made with the skill |

There is **no chat page, no RAG endpoint and no AI Gateway dependency** — do not add
them back.

## QA floor

- `npx tsc --noEmit` and `npm run build` pass; zero hydration/console errors.
- Verify `/pt` and `/en` pages at 1440 px and 390 px: no overflow, fonts resolved
  (Inter/Barlow/Source Serif/JetBrains), focus states visible, `prefers-reduced-motion`
  honoured.
- Contrast ≥ 4.5:1 for body and labels; don't put white body text on terracotta/olive.
- Skill downloads under `/skills/...` return 200 (markdown + base zip).
