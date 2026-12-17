# Animated explainer videos — 9:16 and 16:9

Video production uses the **same pipeline as `aesthetic-science` Workflow 5** (Animated
Scientific Explainer Videos: HTML5/Canvas/SVG rendered with headless Chrome, Python/Pillow
frame renderers, or HyperFrames). Read `../aesthetic-science/SKILL.md` → Workflow 5 first;
this file lists the MarxistAI-specific modes, overrides, and deliverables.

## Formats

| Format | Size | Length | Use |
| --- | --- | --- | --- |
| Vertical short (Reels / TikTok / Shorts) | 1080 × 1920 (9:16), 30 fps | ~60–120 s | One idea, one work, one figure or one author |
| Landscape | 1920 × 1080 (16:9), 30 fps | ~90–180 s | Archive tour, bilingual explainer, figure walkthrough |

Export H.264 MP4 + AAC audio, `+faststart`; keep a lossless master or project folder.

## Available MarxistAI Video Modes (offer via clickable menu)

Always let the user pick a video style via `ask_question` before rendering:

1. **Mode 5E — Cartaz Cinético Construtivista (Default / 1ª opção — MarxistAI Manifesto Poster)** — bold
   poster-first kinetic motion with Anton + Lora Italic + Roboto Mono, alternating
   Vermelho Manifesto / Marfim / Carvão surfaces, subtle animated Constructivist geometry
   (diagonal wedges, concentric rings, hairlines, registration marks, fine screenprint
   grain), halftone cutouts in circular medallions, and kinetic UI/checklist stages.
2. **Mode 5F — Tech Editorial / Canvas Figma + Manim (Dark ↔ Light)** — alternating deep graphite (`#07080B`) and warm off-white fine-grid canvas (`#FAF8F3`), Figma-style blue selection boxes with 4 corner handles and layer tabs (`T text`, `▶ animation`), geometric sans-serif + serif italic emphasis words, word-by-word blur-in top captions, clean glassmorphic UI mockups, and 3Blue1Brown/Manim dark-mode diagrams.
3. **Mode 5D — Colagem Editorial Puramente Visual (Vox-inspired)** — zero text cards or
   bullet lists on stage; layered archival paper/newsprint backgrounds, halftone cutouts,
   torn sky/stripes, spotlight reveals, animated trend curves, and interactive UI mockups.
4. **Mode 5C — Cinema Contínuo (Nature × Kurzgesagt)** — smooth macro-micro-macro visual
   transitions with custom vector/canvas scenes.
5. **Mode 5B / 5A — Editorial UI-Kinetic / Minimal Cream** — clean card-driven explainer
   for data walkthroughs or archive tours.

## Mode 5E — Cartaz Cinético Construtivista (Specification)

Use this mode whenever the user wants the iconic MarxistAI poster aesthetic in motion:

- **Palette & Act Alternation:** alternate surfaces across acts for strong visual rhythm:
  - **Vermelho Manifesto:** `#A9221A` (primary poster red, acts 0/1/3/5)
  - **Marfim:** `#F4EFE6` (archival cream, acts 2/4 and bottom chrome strip)
  - **Carvão / Ink:** `#181716` (high-contrast closing CTA and sharp Constructivist frames)
  - **Pêssego / Peach accent:** `#FFD7C4` (highlight words in Anton display titles on red)
  - **Branco:** `#FFFFFF` (primary display headlines on red/ink)
- **Typography:**
  - **Display headlines:** `Anton` (ALL CAPS, tight leading ~0.95, strong poster scale).
    *Technical rule:* `Anton-Regular.ttf` lacks certain Unicode glyphs (`≠`, `✓`, `↑`);
    always draw those symbols as crisp vector geometry rather than text glyphs.
  - **Editorial subtitles / lead-ins:** `Lora Italic` / `Lora Bold Italic`.
  - **Technical chrome, timecode, badges & URLs:** `Roboto Mono` / `Roboto Mono Bold`.
- **Animated Constructivist Background:** never leave flat solid fills. Layer subtle
  slow-moving diagonal Constructivist wedges, concentric architectural rings, fine
  registration hairlines, and deterministic analog screenprint grain (~4–6% opacity).
- **Frame Chrome:**
  - Top bar: `MARXISTAI` + hairline progress bar + live `MM:SS` timecode in `Roboto Mono`.
  - Top caption strip (inside safe zone): high-contrast pill/bar with primary PT verbatim
    caption (bold) + smaller EN sub-caption directly beneath.
  - Bottom ivory strip (clean, uncluttered): `@handle` + site URL on the left, crimson
    vertical bar + `MARXISTAI` lockup on the right.
- **Visual Focal Stages:**
  - **Cover (`00:00`):** giant stacked Anton headline (white + peach accent), crisp white
    horizontal rule, Lora Italic subtitle.
  - **Halftone Medallions:** knocked-out monochrome halftone cutouts (stopwatch, antique
    books/typewriter, pointing hand, balance scale) inside bold circular frames (ivory
    circle on red; crimson circle on ivory) with gentle scale/parallax easing.
  - **Kinetic Data & UI:** animated counters (`0 → 6.400`), Constructivist comparison bars,
    interactive software walkthroughs (e.g., `CHAT OFF` crossed out with an animated
    crimson X vs. `GEMINI TAREFAS ON` lighting up + `CTRL + V` prompt paste), clickable
    checklist bars flipping to crimson with vector checkmarks, and fanned-out thumbnails
    of real generated kit deliverables.
- **Audio Default (Mode 5E):** firm didactic male narration (e.g., `Orus` PT-BR, or user's
  preferred voice), **no background music, ever** ? never add a music bed, score, synth
  or soundtrack (this overrides the `aesthetic-science` Mode 5C score default); paired
  only with crisp, non-musical tactile transition whooshes and UI click SFX.


## Mode 5F — Tech Editorial / Canvas Figma + Manim (Specification)

Use this mode when the user wants a sleek modern AI/SaaS editorial explainer look
combining Figma-like canvas chrome with 3Blue1Brown/Manim visual clarity:

- **Dark ↔ Light Polarity Alternation:** alternate scenes between deep graphite/black
  (`#07080B` with centered radial spotlight & vignette) and warm off-white (`#FAF8F3`
  with an ultra-fine `36 px` millimeter square grid `#EAE6DC` + soft edge vignette).
- **Accents:** Figma selection blue `#2F80ED` (1.8 px bounding boxes with 4 white-filled
  square corner handles and small blue top-left layer tags like `T text`, `▶ animation`),
  terracotta/amber (`#E05A47`, `#F59E0B`) for progress bars/badges/audio waves, cyan
  (`#38BDF8`) for Manim diagram nodes, and soft green (`#22C55E`) for `Done` status pills.
- **Typography:** geometric sans-serif (`Plus Jakarta Sans` / `DM Sans`) paired with
  **serif italic** (`Playfair Display Italic` / `Lora Bold Italic`) for strategic
  emphasis words inside captions and titles, `Roboto Mono` for badges/UI chrome, and
  math serif (`DejaVuMathTeXGyre`) for technical formulas.
- **Word-by-Word Blur-In Top Captions:** centered in the upper safe zone (no heavy opaque
  bar), revealing words progressively with a quick Gaussian `blur-in` on the newest word,
  serif italic emphasis, and occasional Figma blue selection boxes around hero keywords,
  with a smaller muted second-language sub-caption cleanly underneath.
- **Visual Stages & Motion:** stylized vector UI mockups (rounded cards, soft drop
  shadows on light grid, subtle diagonal glassmorphism glare on dark cards), dark-mode
  Manim/3Blue1Brown node-and-arrow diagrams, continuous micro-motion (animated progress
  bars, waveforms, dashed connectors), and gentle virtual camera zoom/pan.

## MarxistAI universal overrides

- **Palette:** red + earth tokens (`references/design.md`), never the crimson + navy
  science palette of the base.
- **Content comes from the corpus:** every number, quotation and date must be verified
  against the database (`references/corpus.md`). Quote only verbatim passages; cite
  author, work, year and archive id in the end card and in the dossier/script.
- **Languages:** bilingual PT + EN. Pick a primary narration language; the other appears
  as a smaller sub-caption. Verbatim captions only — do not paraphrase what is spoken.
- **No watermark, no brand bug, no "made with" label** (inherited absolute rule).
- **No fabricated stats or timelines.** If a scene shows a figure, use the canonical
  data and styling from `references/figuras.md`.

## Captions & narration (inherited sizes)

- Primary caption: **44 px bold**, 3–5 word verbatim chunk, top pill/bar.
- Secondary caption (other language): **24 px**, directly beneath the primary.
- Captions synced to real speech pauses (Whisper/auto-editor or exact segment timings),
  never approximated. Captions safe-zone: top 18% for 9:16, bottom 22% left clear of
  platform UI.

## Motion & scenes

- One idea per scene; 2–4 s per caption beat; cuts on speech pauses.
- Lead with the subject's world: Constructivist posters, archival surfaces, typographic
  spreads, halftone cutouts, chart bars growing to real values.
- Use the five canonical figures only with real data; animate bars/points from zero to
  their true values and keep axes/labels visible at rest.
- Transitions: hard cuts or 4–8 frame cross-dissolves; nothing bouncy or attention-seeking.
- Sound: **voice narration + subtle non-musical tactile SFX only ? never background
  music** (no music bed, score, synth arpeggio, song or soundtrack), even if the base
  skill suggests one. This rule is absolute for all MarxistAI videos.

## QA checklist

- [ ] Script approved by user before rendering.
- [ ] Numbers match a fresh database query; quotation verbatim; no invented citations.
- [ ] Captions verbatim, PT/EN, legible on a phone, inside safe zones, no overlap with
      cutouts or figures.
- [ ] Missing font glyphs (`≠`, `✓`, `↑`) rendered as crisp vectors (zero tofu boxes).
- [ ] Palette tokens only; no old navy/crimson; no watermark.
- [ ] **No background music at all** (voice narration + optional subtle non-musical SFX only); voice levels normalised (? ?16 LUFS).
- [ ] Multi-frame contact sheet (6–9 key frames) visually inspected before delivery.
- [ ] Output specs verified (`ffprobe`: resolution, fps, codec, duration, audio stream).
- [ ] Store working files under `data/videos/<slug>/` (ignored by Git) and final MP4
      under `web/public/videos/` only if the site needs to show it; link the source credits.
