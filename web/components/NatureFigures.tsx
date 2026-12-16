import type { ReactNode } from 'react';
import type { Locale, Dict } from '@/lib/i18n';
import type { CorpusStats, DecadeLang } from '@/lib/queries';
import type { BubbleStat, HistogramData } from '@/lib/charts-data';
import {
  AUTHOR_COLORS,
  CHART,
  authorSlug,
  compactNumber,
  formatNumberLocale,
} from '@/lib/format';

type FigureProps = {
  num: number;
  title?: string;
  caption: ReactNode;
  source: string;
  children: ReactNode;
};

function Figure({ num, title, caption, source, children }: FigureProps) {
  return (
    <figure className="nfig">
      <div className="nfig-body">{children}</div>
      <figcaption className="nfig-caption">
        <span>
          <strong>Fig. {num}</strong>
          <span className="nfig-sep">|</span>
          {title ? <strong>{title}. </strong> : null}
          {caption}
        </span>
        <span className="nfig-source">{source}</span>
      </figcaption>
    </figure>
  );
}

function Panel({
  label,
  title,
  children,
}: {
  label: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="np">
      <div className="np-head">
        <span className="np-label">{label}</span>
        <span className="np-title">{title}</span>
      </div>
      {children}
    </div>
  );
}

function authorLabel(author: string, dict: Dict): string {
  return dict.authorsShort[authorSlug(author)] ?? author;
}

/* -------------------------------------------------------------------------
   Shared chart pieces
   ------------------------------------------------------------------------- */

function NBars({
  items,
  ariaLabel,
  locale,
  wide = false,
}: {
  items: { key: string; label: string; value: number; color: string; note?: string }[];
  ariaLabel: string;
  locale: Locale;
  wide?: boolean;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  const total = items.reduce((s, i) => s + i.value, 0) || 1;
  return (
    <div className={`nbars${wide ? ' is-wide' : ''}`} role="img" aria-label={ariaLabel}>
      {items.map((it) => (
        <div className="nbar" key={it.key}>
          <div className="nbar-top">
            <span className="nbar-name">{it.label}</span>
            <span className="nbar-val">
              {formatNumberLocale(it.value, locale)} <i>{Math.round((it.value / total) * 100)}%</i>
              {it.note ? <em>{it.note}</em> : null}
            </span>
          </div>
          <div className="nbar-track">
            <span
              style={{
                width: `${Math.max(1.5, (it.value / max) * 100)}%`,
                background: it.color,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function authorBarsData(stats: CorpusStats, dict: Dict, locale: Locale, withWords: boolean) {
  return stats.byAuthor
    .filter((a) => a.n > 0)
    .map((a) => ({
      key: a.author,
      label: authorLabel(a.author, dict),
      value: a.n,
      color: AUTHOR_COLORS[authorSlug(a.author)],
      note: withWords ? `${compactNumber(a.w, locale)} ${dict.common.wordsShort}` : undefined,
    }));
}

function fillDecades(data: { decade: number; n: number }[]) {
  const map = new Map(data.map((d) => [d.decade, d.n]));
  const out: { decade: number; n: number }[] = [];
  for (let d = 1800; d <= 2000; d += 10) out.push({ decade: d, n: map.get(d) ?? 0 });
  return out;
}

function getPeak(cols: { decade: number; n: number }[]) {
  return cols.reduce((a, b) => (b.n > a.n ? b : a), cols[0]);
}

function Decades({ stats, locale }: { stats: CorpusStats; locale: Locale }) {
  const cols = fillDecades(stats.decades);
  const max = Math.max(1, ...cols.map((c) => c.n));
  const peak = getPeak(cols);
  return (
    <div className="ncolchart" role="img" aria-label="documents by decade">
      <div className="ncolplot is-lg">
        {cols.map((c) => {
          const isPeak = c.decade === peak.decade && peak.n > 0;
          return (
            <div
              className="ncol"
              key={c.decade}
              title={`${c.decade}: ${formatNumberLocale(c.n, locale)}`}
            >
              <div className="ncolarea">
                {isPeak && <span className="ncolpeak">{formatNumberLocale(c.n, locale)}</span>}
                <span
                  className={`ncolbar${isPeak ? ' is-peak' : ''}`}
                  style={{ height: c.n === 0 ? '0%' : `${(c.n / max) * 84}%` }}
                />
              </div>
              <span className="ncollabel">{c.decade % 50 === 0 ? c.decade : ''}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Histogram({ data, locale }: { data: HistogramData; locale: Locale }) {
  const max = Math.max(1, ...data.histogram.map((h) => h.n));
  const peakBucket = data.histogram.reduce((a, b) => (b.n > a.n ? b : a), data.histogram[0])?.bucket;
  return (
    <div className="nhist is-lg" role="img" aria-label="length distribution">
      {data.histogram.map((h) => {
        const isPeak = h.bucket === peakBucket;
        return (
          <div
            className="nhist-col"
            key={h.bucket}
            title={`${h.bucket}: ${formatNumberLocale(h.n, locale)}`}
          >
            <div className="nhist-area">
              <span className={`nhist-val${isPeak ? ' is-peak' : ''}`}>
                {formatNumberLocale(h.n, locale)}
              </span>
              <span
                className={`nhist-bar${isPeak ? ' is-peak' : ''}`}
                style={{ height: h.n === 0 ? '0%' : `${(h.n / max) * 84}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------
   Home compact figure — authors + decades (panels a, b)
   ------------------------------------------------------------------------- */

export function HomeFigure({
  stats,
  locale,
  dict,
}: {
  stats: CorpusStats;
  locale: Locale;
  dict: Dict;
}) {
  const f = dict.stats.figures;
  const source = `${f.source} · ${dict.stats.note}`;
  return (
    <Figure
      num={1}
      caption={`${f.authors.toLowerCase()} · ${f.decades.toLowerCase()}.`}
      source={source}
    >
      <div className="nfig-grid nfig-grid-2">
        <Panel label="a" title={f.authors}>
          <NBars items={authorBarsData(stats, dict, locale, false)} ariaLabel={f.authors} locale={locale} />
        </Panel>
        <Panel label="b" title={f.decades}>
          <Decades stats={stats} locale={locale} />
        </Panel>
      </div>
    </Figure>
  );
}

/* -------------------------------------------------------------------------
   Fig. 1 — Documents by decade (World Bank-style time series)
   ------------------------------------------------------------------------- */

export function DecadesFigure({
  stats,
  locale,
  dict,
}: {
  stats: CorpusStats;
  locale: Locale;
  dict: Dict;
}) {
  const f = dict.stats.figures;
  const cols = fillDecades(stats.decades);
  const peak = getPeak(cols);
  return (
    <Figure
      num={1}
      title={f.fig1Title}
      caption={f.fig1Caption(peak.decade, formatNumberLocale(peak.n, locale))}
      source={`${f.source} · ${dict.stats.note}`}
    >
      <Decades stats={stats} locale={locale} />
    </Figure>
  );
}

/* -------------------------------------------------------------------------
   Fig. 2 — Documents by author (ranking)
   ------------------------------------------------------------------------- */

export function AuthorsFigure({
  stats,
  locale,
  dict,
}: {
  stats: CorpusStats;
  locale: Locale;
  dict: Dict;
}) {
  const f = dict.stats.figures;
  return (
    <Figure
      num={2}
      title={f.fig2Title}
      caption={f.fig2Caption}
      source={`${f.source} · ${dict.stats.note}`}
    >
      <NBars
        items={authorBarsData(stats, dict, locale, true)}
        ariaLabel={f.fig2Title}
        locale={locale}
        wide
      />
    </Figure>
  );
}

/* -------------------------------------------------------------------------
   Fig. 3 — Language over time (stacked columns + legend)
   ------------------------------------------------------------------------- */

export function LanguageTimelineFigure({
  stats,
  data,
  locale,
  dict,
}: {
  stats: CorpusStats;
  data: DecadeLang[];
  locale: Locale;
  dict: Dict;
}) {
  const f = dict.stats.figures;
  const map = new Map(data.map((d) => [d.decade, d]));
  const cols: DecadeLang[] = [];
  for (let d = 1800; d <= 2000; d += 10) cols.push(map.get(d) ?? { decade: d, en: 0, pt: 0 });
  const max = Math.max(1, ...cols.map((c) => c.en + c.pt));
  const totalDocs = stats.byLang.reduce((s, l) => s + l.n, 0) || 1;
  const langRow = (lang: 'en' | 'pt') => {
    const stat = stats.byLang.find((l) => l.lang === lang);
    return { n: stat?.n ?? 0, pct: ((stat?.n ?? 0) / totalDocs) * 100 };
  };
  const en = langRow('en');
  const pt = langRow('pt');
  return (
    <Figure
      num={3}
      title={f.fig3Title}
      caption={f.fig3Caption}
      source={`${f.source} · ${dict.stats.note}`}
    >
      <div className="ncolchart" role="img" aria-label={f.fig3Title}>
        <div className="ncolplot is-lg">
          {cols.map((c) => {
            const total = c.en + c.pt;
            return (
              <div
                className="ncol"
                key={c.decade}
                title={`${c.decade}: ${formatNumberLocale(total, locale)}`}
              >
                <div className="ncolarea">
                  <div
                    className="nstackcol"
                    style={{ height: total === 0 ? '0%' : `${(total / max) * 84}%` }}
                  >
                    {c.en > 0 && (
                      <span style={{ height: `${(c.en / total) * 100}%`, background: CHART.umber }} />
                    )}
                    {c.pt > 0 && (
                      <span style={{ height: `${(c.pt / total) * 100}%`, background: CHART.terra }} />
                    )}
                  </div>
                </div>
                <span className="ncollabel">{c.decade % 50 === 0 ? c.decade : ''}</span>
              </div>
            );
          })}
        </div>
        <ul className="nlegend nlegend-stats">
          <li>
            <i style={{ background: CHART.umber }} />
            <span className="nlegend-name">{f.langEn}</span>
            <strong>{formatNumberLocale(en.n, locale)}</strong>
            <em>{en.pct.toFixed(1).replace('.', locale === 'pt' ? ',' : '.')}%</em>
          </li>
          <li>
            <i style={{ background: CHART.terra }} />
            <span className="nlegend-name">{f.langPt}</span>
            <strong>{formatNumberLocale(pt.n, locale)}</strong>
            <em>{pt.pct.toFixed(1).replace('.', locale === 'pt' ? ',' : '.')}%</em>
          </li>
        </ul>
      </div>
    </Figure>
  );
}

/* -------------------------------------------------------------------------
   Fig. 4 — Authors over time (Gapminder-style bubble chart)
   ------------------------------------------------------------------------- */

type BubbleLabelBox = { x: number; y: number; w: number; h: number; anchor: 'start' | 'middle' | 'end' };

function BubbleSvg({
  data,
  locale,
  dict,
  compact,
}: {
  data: BubbleStat[];
  locale: Locale;
  dict: Dict;
  compact: boolean;
}) {
  const f = dict.stats.figures;
  const W = compact ? 360 : 720;
  const H = compact ? 282 : 330;
  const m = compact ? { l: 38, r: 12, t: 14, b: 34 } : { l: 58, r: 34, t: 42, b: 40 };
  // The residual "unknown" bucket is left out so the four main authors stay legible.
  const rows = data.filter((d) => d.n > 0 && d.author !== 'unknown');
  const years = rows.map((d) => d.avgYear);
  const minX = Math.floor(Math.min(...years) - 4);
  const maxX = Math.ceil(Math.max(...years) + 4);
  const maxN = Math.max(1, ...rows.map((d) => d.n));
  const yStep = maxN > 1200 ? 500 : 250;
  const yMax = Math.ceil((maxN * (compact ? 1.04 : 1.08)) / yStep) * yStep;
  const yTicks: number[] = [];
  for (let v = 0; v <= yMax; v += yStep) yTicks.push(v);
  const xStep = compact && maxX - minX > 48 ? 20 : 10;
  const xTicks: number[] = [];
  for (let y = Math.ceil(minX / xStep) * xStep; y <= maxX; y += xStep) xTicks.push(y);
  const sx = (year: number) => m.l + ((year - minX) / Math.max(1, maxX - minX)) * (W - m.l - m.r);
  const sy = (n: number) => m.t + (1 - n / yMax) * (H - m.t - m.b);
  const maxWords = Math.max(1, ...rows.map((d) => d.words));
  const radius = (words: number) => (compact ? 7 : 9) + (compact ? 15 : 25) * Math.sqrt(words / maxWords);

  const circles = rows.map((d) => ({ ...d, cx: sx(d.avgYear), cy: sy(d.n), r: radius(d.words) }));
  const placed: BubbleLabelBox[] = [];

  const nameFont = compact ? 10.5 : 12.5;
  const subFont = compact ? 9 : 10.5;
  const lineH = compact ? 11.5 : 13;
  const boxH = lineH * 2 + 5;
  const charW = (font: number) => font * 0.62;

  const collideCircle = (box: BubbleLabelBox, self: (typeof circles)[number]) => {
    for (const c of circles) {
      if (c === self) continue;
      const nx = Math.max(box.x, Math.min(c.cx, box.x + box.w));
      const ny = Math.max(box.y, Math.min(c.cy, box.y + box.h));
      if (Math.hypot(c.cx - nx, c.cy - ny) < c.r + (compact ? 2.5 : 5)) return true;
    }
    return false;
  };
  const collideBox = (box: BubbleLabelBox) =>
    placed.some(
      (p) =>
        !(
          box.x + box.w < p.x - 2 ||
          box.x > p.x + p.w + 2 ||
          box.y + box.h < p.y - 1 ||
          box.y > p.y + p.h + 1
        ),
    );

  const labels = [...circles]
    .sort((a, b) => b.n - a.n)
    .map((b) => {
      const key = authorSlug(b.author);
      const name = dict.authorsShort[key];
      const sub = `${formatNumberLocale(b.n, locale)} ${compact ? 'docs' : dict.common.documents}`;
      const w = Math.max(name.length * charW(nameFont), sub.length * charW(subFont)) + 4;
      const pad = compact ? 6 : 8;
      const candidates: { x: number; y: number; anchor: 'start' | 'middle' | 'end' }[] = [
        { x: b.cx - w / 2, y: b.cy - b.r - pad - boxH, anchor: 'middle' },
        { x: b.cx + b.r + pad, y: b.cy - boxH / 2, anchor: 'start' },
        { x: b.cx - b.r - pad - w, y: b.cy - boxH / 2, anchor: 'end' },
        { x: b.cx - w / 2, y: b.cy + b.r + pad, anchor: 'middle' },
      ];
      let chosen: BubbleLabelBox | null = null;
      for (const c of candidates) {
        const box: BubbleLabelBox = { x: c.x, y: c.y, w, h: boxH, anchor: c.anchor };
        const inside =
          box.x >= 2 &&
          box.x + box.w <= W - 2 &&
          box.y >= (compact ? 2 : 18) &&
          box.y + box.h <= H - m.b + (compact ? 0 : 9);
        if (!inside) continue;
        if (collideCircle(box, b) || collideBox(box)) continue;
        chosen = box;
        break;
      }
      if (!chosen) {
        const top = candidates[0];
        chosen = {
          x: Math.max(2, Math.min(W - 2 - w, top.x)),
          y: Math.max(compact ? 2 : 18, top.y),
          w,
          h: boxH,
          anchor: 'middle',
        };
      }
      placed.push(chosen);
      const textX =
        chosen.anchor === 'start' ? chosen.x : chosen.anchor === 'end' ? chosen.x + chosen.w : chosen.x + chosen.w / 2;
      return { b, key, name, sub, box: chosen, textX, nameY: chosen.y + lineH - 1, subY: chosen.y + lineH * 2 };
    });

  return (
    <svg
      className={`nsvg${compact ? ' is-compact' : ''}`}
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={f.fig4Title}
    >
      {!compact && (
        <>
          <text x={m.l} y={14} className="nsvg-axistitle">{f.bubbleY}</text>
          <text x={W - m.r} y={14} textAnchor="end" className="nsvg-axistitle">{f.bubbleX}</text>
        </>
      )}
      {yTicks.map((t) => (
        <g key={t}>
          <line x1={m.l} x2={W - m.r} y1={sy(t)} y2={sy(t)} stroke="#efe6da" strokeWidth="1" />
          <line x1={m.l - 4} x2={m.l} y1={sy(t)} y2={sy(t)} stroke={CHART.ink} strokeWidth="1" />
          <text x={m.l - 8} y={sy(t) + 3.5} textAnchor="end" className="nsvg-tick">
            {formatNumberLocale(t, locale)}
          </text>
        </g>
      ))}
      {xTicks.map((t) => (
        <g key={t}>
          <line x1={sx(t)} x2={sx(t)} y1={H - m.b} y2={H - m.b + 4} stroke={CHART.ink} strokeWidth="1" />
          <text x={sx(t)} y={H - m.b + 16} textAnchor="middle" className="nsvg-tick">{t}</text>
        </g>
      ))}
      <line x1={m.l} x2={m.l} y1={m.t} y2={H - m.b} stroke={CHART.ink} strokeWidth="1" />
      <line x1={m.l} x2={W - m.r} y1={H - m.b} y2={H - m.b} stroke={CHART.ink} strokeWidth="1" />

      {circles.map((b) => {
        const key = authorSlug(b.author);
        return (
          <circle
            key={b.author}
            cx={b.cx}
            cy={b.cy}
            r={b.r}
            fill={AUTHOR_COLORS[key]}
            fillOpacity="0.72"
            stroke="#fff"
            strokeWidth="1.5"
          >
            <title>{`${dict.authorsShort[key]}: ${formatNumberLocale(b.n, locale)} ${dict.common.documents} · ${compactNumber(b.words, locale)} ${dict.common.wordsShort} · ${Math.round(b.avgYear)}`}</title>
          </circle>
        );
      })}
      {labels.map((l) => (
        <g key={l.b.author}>
          <text x={l.textX} y={l.nameY} textAnchor={l.box.anchor} className="nsvg-bubblename">{l.name}</text>
          <text x={l.textX} y={l.subY} textAnchor={l.box.anchor} className="nsvg-ann">{l.sub}</text>
        </g>
      ))}
    </svg>
  );
}

export function BubbleFigure({
  data,
  locale,
  dict,
}: {
  data: BubbleStat[];
  locale: Locale;
  dict: Dict;
}) {
  const f = dict.stats.figures;
  return (
    <Figure
      num={4}
      title={f.fig4Title}
      caption={f.fig4Caption}
      source={`${f.source} · ${dict.stats.note}`}
    >
      <div className="only-desktop">
        <BubbleSvg data={data} locale={locale} dict={dict} compact={false} />
      </div>
      <div className="only-mobile">
        <BubbleSvg data={data} locale={locale} dict={dict} compact />
      </div>
    </Figure>
  );
}

export function HistogramFigure({
  data,
  locale,
  dict,
}: {
  data: HistogramData;
  locale: Locale;
  dict: Dict;
}) {
  const f = dict.stats.figures;
  return (
    <Figure
      num={5}
      title={f.fig5Title}
      caption={f.fig5Caption(`${formatNumberLocale(Math.round(data.medianWords), locale)} ${dict.common.wordsShort}`)}
      source={`${f.source} · ${dict.stats.note}`}
    >
      <Histogram data={data} locale={locale} />
      <div className="nhist-axis" aria-hidden="true">
        {f.histBins.map((b) => (
          <span key={b}>{b}</span>
        ))}
      </div>
    </Figure>
  );
}
