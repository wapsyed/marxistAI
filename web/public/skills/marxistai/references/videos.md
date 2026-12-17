# Animated explainer videos — 9:16 and 16:9

Video production uses the **same pipeline as `aesthetic-science` Workflow 5** (Animated
Scientific Explainer Videos: HTML5/Canvas/SVG rendered with headless Chrome or
HyperFrames). Read `../aesthetic-science/SKILL.md` → Workflow 5 first; this file lists
the MarxistAI-specific overrides and deliverables.

## Formats

| Format | Size | Length | Use |
| --- | --- | --- | --- |
| Vertical short (Reels / TikTok / Shorts) | 1080 × 1920 (9:16), 30 fps | ~60–120 s | One idea, one work, one figure or one author |
| Landscape | 1920 × 1080 (16:9), 30 fps | ~90–180 s | Archive tour, bilingual explainer, figure walkthrough |

Export H.264 MP4 + AAC audio, `+faststart`; keep a lossless master or project folder.

## MarxistAI overrides

- **Palette:** red + earth tokens (`references/design.md`), never the crimson + navy
  science palette of the base. White/warm sand backgrounds, ink text `#241C18`, accents
  `#B3261E`, `#C8583E`, `#C28E3C`, `#6E7B4B`, `#5A4636`.
- **Type:** Barlow Condensed (titles, uppercase), Inter (body/labels), JetBrains Mono
  (numbers, dates, citations). Reader passages in Source Serif 4 italic.
- **Content comes from the corpus:** every number, quotation and date must be verified
  against the database (`references/corpus.md`). Quote only verbatim passages; cite
  author, work, year and archive id in the end card and in the caption text.
- **Languages:** bilingual PT + EN. Pick a primary narration language; the other appears
  as a smaller sub-caption. Verbatim captions only — do not paraphrase what is spoken.
- **No watermark, no brand bug, no "made with" label** (inherited absolute rule).
- **No fabricated stats or timelines.** If a scene shows a figure, use the canonical
  data and styling from `references/figuras.md`.

## Captions & narration (inherited sizes)

- Primary caption: **44 px bold**, 3–5 word verbatim chunk, top pill.
- Secondary caption (other language): **24 px**, directly beneath the primary.
- Brisk narration (Kore/Aoede-style voice), ~0.4 s breaths between sentences.
- Captions synced to real speech pauses (Whisper/auto-editor or script timings), never
  approximated. Captions safe-zone: top 18% for 9:16, bottom 22% left clear of platform UI.

## Motion & scenes

- One idea per scene; 2–4 s per caption beat; cuts on speech pauses.
- Lead with the subject's world: paper/archival surfaces, typographic spreads, portfolio
  pages, chart bars growing to real values, bubble charts easing into place.
- Use the five canonical figures only with real data; animate bars/points from zero to
  their true values and keep axes/labels visible at rest.
- Transitions: hard cuts or 4–8 frame cross-dissolves; nothing bouncy or attention-seeking.
- **Sound: no background music.** Never add a music bed, score, synth arpeggio, song or
  soundtrack to any MarxistAI video — this overrides the `aesthetic-science` Mode 5C
  audio default. Use voice narration only; optional subtle non-musical SFX (e.g. a soft
  transition tick) are allowed but must never be musical or compete with speech.

## Suggested 60 s vertical script (example structure)

1. **0–3 s Hook** — one line + archival spread ("O Capital, em 6.459 documentos?" → use the verified number).
2. **3–15 s Context** — author, year, language badge; one verified quotation.
3. **15–40 s Development** — 2–3 captioned beats with a figure or reader excerpt.
4. **40–52 s Payoff** — what the archive allows you to verify (bibliographic source).
5. **52–60 s End card** — work title, archive URL `wapsyed.github.io/marxistAI`, "Fonte: Marxists Internet Archive", PT/EN.

Landscape scripts follow the same arc with room for an on-screen figure and side
explanations.

## QA checklist

- [ ] Numbers match a fresh database query; quotation verbatim; citation + year present.
- [ ] Captions verbatim, PT/EN, sizes 44/24 px, inside safe zones, no overlap with faces/figures.
- [ ] Palette tokens only; no old navy/crimson; no watermark.
- [ ] **No background music at all** (voice narration only; optional subtle non-musical SFX); voice levels normalised (≈ −16 LUFS).
- [ ] 3×3 contact sheet inspected at mobile and desktop sizes; text legible on a phone.
- [ ] Output specs verified (`ffprobe`: resolution, fps, codec, duration, audio stream).
- [ ] Store working files under `data/videos/<slug>/` (ignored by Git) and final MP4
      under `web/public/videos/` only if the site needs to show it; link the source credits.

## Tooling

Follow the base skill's W5 tooling: HTML/CSS/Canvas/SVG composition, deterministic
timings, headless Chrome capture (Playwright/Puppeteer) or HyperFrames, ffmpeg for
encoding. Keep a `render.mjs`/`index.html` project per video so the piece can be
re-rendered after corpus updates.
