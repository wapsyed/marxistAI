#!/usr/bin/env python3
"""
Generates 4 publication-grade Nature News & Views template charts in Python (matplotlib)
as pure-vector SVGs with dynamic color-slot bindings for the Nature ColorBrewer Evaluator.
"""

import re
from pathlib import Path
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

OUT_DIR = Path(__file__).resolve().parent
OUT_DIR.mkdir(parents=True, exist_ok=True)

# Unique 6-slot sentinel hexes so matplotlib outputs exact vector fills/strokes
# that we bind cleanly to dynamic CSS classes (cb-fill-0..5 / cb-stroke-0..5)
SENTINELS = [
    "#c01001",  # slot 0
    "#c01002",  # slot 1
    "#c01003",  # slot 2
    "#c01004",  # slot 3
    "#c01005",  # slot 4
    "#c01006",  # slot 5
]
TEXT_SENTINELS = [
    "#a01001",
    "#a01002",
    "#a01003",
    "#a01004",
    "#a01005",
    "#a01006",
]
BG_SENTINEL = "#fcfcfd"
BAND_SENTINEL = "#f1f2f3"

# Default Nature palette (for standalone SVG viewing outside the web page)
DEFAULT_COLORS = ["#DCE2E8", "#B9C3CE", "#8A99A8", "#4BA1D4", "#0072B2", "#B81D24"]
DEFAULT_TEXTS = ["#1A1A1A", "#1A1A1A", "#1A1A1A", "#1A1A1A", "#FFFFFF", "#FFFFFF"]


def setup_matplotlib():
    plt.rcParams.update({
        "font.family": "sans-serif",
        "font.sans-serif": ["Inter", "Liberation Sans", "Helvetica", "DejaVu Sans"],
        "axes.edgecolor": "#1A1A1A",
        "axes.linewidth": 1.0,
        "axes.spines.top": False,
        "axes.spines.right": False,
        "xtick.direction": "out",
        "ytick.direction": "out",
        "xtick.color": "#1A1A1A",
        "ytick.color": "#1A1A1A",
        "text.color": "#1A1A1A",
        "svg.fonttype": "none",
        "figure.facecolor": BG_SENTINEL,
        "axes.facecolor": BG_SENTINEL,
        "savefig.facecolor": BG_SENTINEL,
    })


def tag_svg_slots(svg_text: str, prefix: str) -> str:
    """
    Replaces sentinel hex colors with CSS-variable driven fills/strokes (with static
    fallback hexes so the SVG also renders crisply in Illustrator/Canva!) and
    scopes matplotlib internal clip/def IDs with a unique prefix.
    """
    # Strip XML/DOCTYPE preamble for clean inline embedding while keeping valid SVG
    svg_text = re.sub(r'<\?xml[^>]*\?>\s*', '', svg_text)
    svg_text = re.sub(r'<!DOCTYPE[^>]*>\s*', '', svg_text)

    # Prefix internal IDs (matplotlib uses id="p1234..." / url(#p1234...)) so multiple SVGs never clash
    ids = set(re.findall(r'\bid="([^"]+)"', svg_text))
    for old_id in sorted(ids, key=len, reverse=True):
        new_id = f"{prefix}_{old_id}"
        svg_text = svg_text.replace(f'id="{old_id}"', f'id="{new_id}"')
        svg_text = svg_text.replace(f'url(#{old_id})', f'url(#{new_id})')
        svg_text = svg_text.replace(f'xlink:href="#{old_id}"', f'xlink:href="#{new_id}"')
        svg_text = svg_text.replace(f'href="#{old_id}"', f'href="#{new_id}"')

    # Replace sentinel surface & band fills with data-cb attributes + default fallback
    def replace_style_color(text, sentinel, var_name, fallback):
        # Handle inline style="fill: #c01001; ..." or stroke: #c01001
        pat_fill = re.compile(rf'(fill\s*:\s*){re.escape(sentinel)}\b', re.IGNORECASE)
        pat_stroke = re.compile(rf'(stroke\s*:\s*){re.escape(sentinel)}\b', re.IGNORECASE)
        text = pat_fill.sub(rf'\1var({var_name}, {fallback})', text)
        text = pat_stroke.sub(rf'\1var({var_name}, {fallback})', text)
        # Also handle attribute fill="#c01001"
        text = re.sub(rf'fill="{re.escape(sentinel)}"', f'fill="var({var_name}, {fallback})"', text, flags=re.IGNORECASE)
        text = re.sub(rf'stroke="{re.escape(sentinel)}"', f'stroke="var({var_name}, {fallback})"', text, flags=re.IGNORECASE)
        return text

    svg_text = replace_style_color(svg_text, BG_SENTINEL, "--cb-bg", "#FFFFFF")
    svg_text = replace_style_color(svg_text, BAND_SENTINEL, "--cb-band", "#F2F2F2")
    for idx, sent in enumerate(SENTINELS):
        svg_text = replace_style_color(svg_text, sent, f"--cb-c{idx}", DEFAULT_COLORS[idx])
    for idx, sent in enumerate(TEXT_SENTINELS):
        svg_text = replace_style_color(svg_text, sent, f"--cb-t{idx}", DEFAULT_TEXTS[idx])

    # Make SVG fluid responsive while preserving exact viewBox
    svg_text = re.sub(r'<svg([^>]*?)width="[^"]+"([^>]*?)height="[^"]+"', r'<svg\1\2', svg_text, count=1)
    return svg_text


def make_grouped_bars():
    fig, ax = plt.subplots(figsize=(4.8, 2.75))
    groups = ["Vaccination", "Infection", "Injury"]
    x = np.arange(len(groups))
    n = 6
    width = 0.125
    vals = [
        [34, 41, 29],
        [42, 48, 36],
        [51, 56, 44],
        [63, 68, 59],
        [74, 79, 71],
        [88, 94, 85],
    ]
    for i in range(n):
        offset = (i - (n - 1) / 2) * width
        ax.bar(x + offset, vals[i], width=width * 0.88, color=SENTINELS[i], edgecolor="none", zorder=3)

    ax.set_xticks(x)
    ax.set_xticklabels(groups, fontsize=8.5, fontweight="bold")
    ax.set_ylim(0, 108)
    ax.set_yticks([0, 25, 50, 75, 100])
    ax.tick_params(axis="y", length=0, labelsize=8)
    ax.tick_params(axis="x", length=3, width=0.8)
    ax.spines["left"].set_visible(False)
    ax.spines["bottom"].set_linewidth(1.5)
    ax.yaxis.grid(True, linestyle=":", linewidth=0.7, color="#5A5750", zorder=0)
    ax.set_ylabel("Module score (%)", fontsize=8.5, fontweight="bold")
    ax.set_title("a  Grouped cohort bars (6 classes)", loc="left", fontsize=9.5, fontweight="bold", pad=10)
    # Focal callout on last bar of Infection
    ax.text(1 + (5 - 2.5) * width, 97, "+26%", ha="center", va="bottom", fontsize=7.8, fontweight="bold", color="#1A1A1A")
    fig.tight_layout(pad=0.8)

    raw_path = OUT_DIR / "cb_bars.svg"
    fig.savefig(raw_path, format="svg")
    plt.close(fig)
    tagged = tag_svg_slots(raw_path.read_text(encoding="utf-8"), "cbbars")
    raw_path.write_text(tagged, encoding="utf-8")
    return tagged


def make_trajectories():
    fig, ax = plt.subplots(figsize=(4.8, 2.75))
    t = np.linspace(0, 10, 80)

    # Alternating vertical phase bands
    ax.axvspan(0, 2.5, color=BAND_SENTINEL, zorder=0)
    ax.axvspan(5.0, 7.5, color=BAND_SENTINEL, zorder=0)

    curves = [
        22 + 12 * np.sin(t * 0.45) + 0.8 * t,
        32 + 15 * np.sin(t * 0.42 + 0.5) + 1.1 * t,
        42 + 18 * np.sin(t * 0.38 + 1.0) + 1.3 * t,
        52 + 20 * np.cos(t * 0.36 - 0.6) + 1.2 * t,
        62 + 16 * np.sin(t * 0.50 - 0.3) + 1.8 * t,
        24 + 58 / (1 + np.exp(-(t - 4.8) * 0.95)),
    ]
    labels = ["C1", "C2", "C3", "C4", "C5", "Focal"]
    for i, y in enumerate(curves):
        lw = 2.2 if i == 5 else 1.5
        ax.fill_between(t, y - 4.2, y + 4.2, color=SENTINELS[i], alpha=0.14, linewidth=0, zorder=2)
        ax.plot(t, y, color=SENTINELS[i], linewidth=lw, zorder=3 + i * 0.1)
        ax.text(10.18, y[-1], labels[i], va="center", ha="left", fontsize=7.5,
                fontweight="bold" if i == 5 else "normal", color="#1A1A1A")

    ax.set_xlim(0, 11.4)
    ax.set_ylim(0, 105)
    ax.set_xticks([0, 2.5, 5.0, 7.5, 10.0])
    ax.set_xticklabels(["0h", "6h", "24h", "Day 3", "Day 7"], fontsize=8)
    ax.set_yticks([0, 25, 50, 75, 100])
    ax.tick_params(axis="y", length=0, labelsize=8)
    ax.spines["left"].set_visible(False)
    ax.spines["bottom"].set_linewidth(1.5)
    ax.yaxis.grid(True, linestyle=":", linewidth=0.7, color="#5A5750", zorder=1)
    ax.set_ylabel("Response (%)", fontsize=8.5, fontweight="bold")
    ax.set_title("b  Multi-stage trajectories & 95% CI", loc="left", fontsize=9.5, fontweight="bold", pad=10)
    fig.tight_layout(pad=0.8)

    raw_path = OUT_DIR / "cb_lines.svg"
    fig.savefig(raw_path, format="svg")
    plt.close(fig)
    tagged = tag_svg_slots(raw_path.read_text(encoding="utf-8"), "cblines")
    raw_path.write_text(tagged, encoding="utf-8")
    return tagged


def make_heatmap():
    fig, ax = plt.subplots(figsize=(4.8, 2.75))
    # Discrete 6-level matrix (values 0..5 map directly to SENTINELS[0..5])
    mat = np.array([
        [0, 1, 2, 3, 4, 5],
        [1, 0, 1, 2, 5, 4],
        [2, 1, 3, 4, 5, 3],
        [3, 2, 4, 5, 3, 2],
        [5, 4, 3, 2, 1, 0],
    ])
    rows = ["Control", "Early", "Peak", "Late", "Resol."]
    cols = ["ISG15", "IFIT1", "MX1", "TNF", "IL1B", "HMGN1"]

    nrows, ncols = mat.shape
    for r in range(nrows):
        for c in range(ncols):
            lvl = mat[r, c]
            rect = plt.Rectangle((c, nrows - 1 - r), 1, 1,
                                 facecolor=SENTINELS[lvl], edgecolor="#FFFFFF", linewidth=1.6, zorder=2)
            ax.add_patch(rect)
            val_txt = f"{(lvl / 5.0) * 2 - 1:+.1f}"
            ax.text(c + 0.5, nrows - 1 - r + 0.5, val_txt, ha="center", va="center",
                    fontsize=7.3, fontweight="bold",
                    color=TEXT_SENTINELS[lvl], zorder=3)

    ax.set_xlim(0, ncols)
    ax.set_ylim(0, nrows)
    ax.set_xticks(np.arange(ncols) + 0.5)
    ax.set_xticklabels(cols, fontsize=8, fontstyle="italic")
    ax.set_yticks(np.arange(nrows) + 0.5)
    ax.set_yticklabels(rows[::-1], fontsize=8)
    ax.tick_params(length=0)
    for sp in ax.spines.values():
        sp.set_visible(False)
    ax.set_title("c  Module expression matrix (sequential / diverging)", loc="left", fontsize=9.5, fontweight="bold", pad=10)
    fig.tight_layout(pad=0.8)

    raw_path = OUT_DIR / "cb_heatmap.svg"
    fig.savefig(raw_path, format="svg")
    plt.close(fig)
    tagged = tag_svg_slots(raw_path.read_text(encoding="utf-8"), "cbheat")
    raw_path.write_text(tagged, encoding="utf-8")
    return tagged


def make_stacked_proportions():
    fig, ax = plt.subplots(figsize=(4.8, 2.75))
    decades = ["1980s", "1990s", "2000s", "2010s", "2020s"]
    x = np.arange(len(decades))
    shares = np.array([
        [34, 28, 22, 18, 14],
        [20, 21, 19, 17, 15],
        [16, 17, 18, 17, 16],
        [12, 14, 16, 18, 19],
        [10, 11, 13, 15, 17],
        [ 8,  9, 12, 15, 19],
    ])
    bottom = np.zeros(len(decades))
    for i in range(6):
        ax.bar(x, shares[i], width=0.58, bottom=bottom, color=SENTINELS[i],
               edgecolor="#FFFFFF", linewidth=1.2, zorder=3)
        bottom += shares[i]

    ax.set_xticks(x)
    ax.set_xticklabels(decades, fontsize=8.5, fontweight="bold")
    ax.set_ylim(0, 106)
    ax.set_yticks([0, 25, 50, 75, 100])
    ax.tick_params(axis="y", length=0, labelsize=8)
    ax.tick_params(axis="x", length=0)
    ax.spines["left"].set_visible(False)
    ax.spines["bottom"].set_linewidth(1.5)
    ax.yaxis.grid(True, linestyle=":", linewidth=0.7, color="#5A5750", zorder=0)
    ax.set_ylabel("Share (%)", fontsize=8.5, fontweight="bold")
    ax.set_title("d  Proportional composition stack (adjacent contrast)", loc="left", fontsize=9.5, fontweight="bold", pad=10)
    fig.tight_layout(pad=0.8)

    raw_path = OUT_DIR / "cb_stacked.svg"
    fig.savefig(raw_path, format="svg")
    plt.close(fig)
    tagged = tag_svg_slots(raw_path.read_text(encoding="utf-8"), "cbstack")
    raw_path.write_text(tagged, encoding="utf-8")
    return tagged


def main():
    setup_matplotlib()
    make_grouped_bars()
    make_trajectories()
    make_heatmap()
    make_stacked_proportions()
    print("Generated 4 Python matplotlib ColorBrewer SVG templates in", OUT_DIR)


if __name__ == "__main__":
    main()
