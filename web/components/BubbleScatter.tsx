'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { getDict, type Locale } from '@/lib/i18n';

export type BubbleLitePoint = { code: string; name: string; region: string; x: number; y: number; pop: number };
export type BubbleSnapshotLite = { year: number; points: BubbleLitePoint[] };
export type BubbleHighlightLite = { code: string; name: string; color: string; n: number };

type Fmt = 'int' | 'dec1' | 'dec2' | 'usd';

type Props = {
  snapshots: BubbleSnapshotLite[];
  highlights: BubbleHighlightLite[];
  regionColors: Record<string, string>;
  logX?: boolean;
  xTicks: number[];
  yTicks: number[];
  xFmt: Fmt;
  yFmt: Fmt;
  xTitle: string;
  yTitle: string;
  ariaLabel: string;
  locale: Locale;
  caption?: string;
};

const W = 760;
const H = 456;
const M = { l: 58, r: 34, t: 18, b: 62 };

function fmtValue(v: number, kind: Fmt, locale: Locale): string {
  const tag = locale === 'pt' ? 'pt-BR' : 'en-US';
  if (kind === 'usd') return `US$ ${Math.round(v).toLocaleString(tag)}`;
  if (kind === 'dec2') return v.toLocaleString(tag, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (kind === 'dec1') return v.toLocaleString(tag, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return Math.round(v).toLocaleString(tag);
}

function fmtPop(v: number, locale: Locale): string {
  const tag = locale === 'pt' ? 'pt-BR' : 'en-US';
  if (v >= 1e9) return `${(v / 1e9).toLocaleString(tag, { maximumFractionDigits: 2 })} ${locale === 'pt' ? 'bi' : 'bn'}`;
  if (v >= 1e6) return `${(v / 1e6).toLocaleString(tag, { maximumFractionDigits: 1 })} ${locale === 'pt' ? 'mi' : 'M'}`;
  return v.toLocaleString(tag, { maximumFractionDigits: 0 });
}

export default function BubbleScatter({
  snapshots,
  highlights,
  regionColors,
  logX = false,
  xTicks,
  yTicks,
  xFmt,
  yFmt,
  xTitle,
  yTitle,
  ariaLabel,
  locale,
}: Props) {
  const dict = getDict(locale);
  const t = dict.stats.social;
  const [idx, setIdx] = useState(Math.max(0, snapshots.length - 1));
  const [playing, setPlaying] = useState(false);
  const [hover, setHover] = useState<{ p: BubbleLitePoint; left: number; top: number } | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (!playing || snapshots.length < 2) return;
    timer.current = window.setInterval(() => {
      setIdx((i) => (i + 1) % snapshots.length);
    }, 1300);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [playing, snapshots.length]);

  const snapshot = snapshots[idx] ?? snapshots[0];
  const highlightMap = useMemo(() => new Map(highlights.map((h) => [h.code, h])), [highlights]);

  const x0 = xTicks[0];
  const x1 = xTicks[xTicks.length - 1];
  const y0 = yTicks[0];
  const y1 = yTicks[yTicks.length - 1];

  const sx = (v: number) => {
    const xv = logX ? Math.log10(Math.max(v, 1)) : v;
    const a = logX ? Math.log10(x0) : x0;
    const b = logX ? Math.log10(x1) : x1;
    const clamped = Math.min(b, Math.max(a, xv));
    return M.l + ((clamped - a) / (b - a)) * (W - M.l - M.r);
  };
  const sy = (v: number) => {
    const clamped = Math.min(y1, Math.max(y0, v));
    return M.t + (1 - (clamped - y0) / (y1 - y0)) * (H - M.t - M.b);
  };

  const points = snapshot?.points ?? [];
  const maxPop = Math.max(1, ...points.map((p) => p.pop));
  const rOf = (pop: number) => 2.6 + 23 * Math.sqrt(pop / maxPop);

  const visibleHighlights = highlights
    .map((h) => ({ h, p: points.find((pt) => pt.code === h.code) }))
    .filter((x) => x.p);

  const regions = ['africa', 'americas', 'asia', 'europe', 'oceania'].filter(
    (r) => regionColors[r] && points.some((p) => p.region === r),
  );

  return (
    <div className="bub">
      {snapshots.length > 1 && (
        <div className="bub-controls">
          <button
            type="button"
            className="btn btn-sm bub-play"
            onClick={() => setPlaying((p) => !p)}
            aria-pressed={playing}
          >
            {playing ? t.pause : t.play}
          </button>
          <label className="bub-slider-wrap">
            <span className="bub-year" aria-live="polite">{snapshot.year}</span>
            <span className="sr-only">{t.year}</span>
            <input
              type="range"
              className="bub-slider"
              min={0}
              max={snapshots.length - 1}
              step={1}
              value={idx}
              onChange={(e) => {
                setPlaying(false);
                setIdx(Number(e.target.value));
              }}
              aria-label={t.year}
              aria-valuetext={String(snapshot.year)}
            />
          </label>
          <div className="bub-years" aria-hidden="true">
            <span>{snapshots[0].year}</span>
            <span>{snapshots[snapshots.length - 1].year}</span>
          </div>
        </div>
      )}

      <div className="bub-plot" onPointerLeave={() => setHover(null)}>
        <div className="svg-scroll">
          <svg
            className="nsvg bub-svg"
            viewBox={`0 0 ${W} ${H}`}
            style={{ minWidth: 560 }}
            role="img"
            aria-label={ariaLabel}
          >
            {yTicks.map((v) => (
              <g key={`y${v}`}>
                <line x1={M.l} x2={W - M.r} y1={sy(v)} y2={sy(v)} stroke="#EFE6DA" strokeWidth="1" />
                <line x1={M.l - 4} x2={M.l} y1={sy(v)} y2={sy(v)} stroke="#241C18" strokeWidth="1" />
                <text x={M.l - 9} y={sy(v) + 3.5} textAnchor="end" className="nsvg-tick">
                  {fmtValue(v, yFmt, locale)}
                </text>
              </g>
            ))}
            {xTicks.map((v) => (
              <g key={`x${v}`}>
                <line x1={sx(v)} x2={sx(v)} y1={H - M.b} y2={H - M.b + 4} stroke="#241C18" strokeWidth="1" />
                <text x={sx(v)} y={H - M.b + 17} textAnchor="middle" className="nsvg-tick">
                  {fmtValue(v, xFmt, locale)}
                </text>
              </g>
            ))}
            <line x1={M.l} x2={M.l} y1={M.t} y2={H - M.b} stroke="#241C18" strokeWidth="1" />
            <line x1={M.l} x2={W - M.r} y1={H - M.b} y2={H - M.b} stroke="#241C18" strokeWidth="1" />
            <text x={M.l} y={12} className="nsvg-axistitle">{yTitle}</text>
            <text x={(M.l + W - M.r) / 2} y={H - 9} textAnchor="middle" className="nsvg-axistitle">{xTitle}</text>

            {points
              .filter((p) => !highlightMap.has(p.code))
              .map((p) => (
                <circle
                  key={p.code}
                  cx={sx(p.x).toFixed(1)}
                  cy={sy(p.y).toFixed(1)}
                  r={rOf(p.pop).toFixed(2)}
                  fill={regionColors[p.region] ?? '#A6968A'}
                  fillOpacity="0.42"
                  onPointerEnter={(e) =>
                    setHover({
                      p,
                      left: (sx(p.x) / W) * 100,
                      top: (sy(p.y) / H) * 100,
                    })
                  }
                  onPointerMove={(e) =>
                    setHover({
                      p,
                      left: (sx(p.x) / W) * 100,
                      top: (sy(p.y) / H) * 100,
                    })
                  }
                />
              ))}

            {visibleHighlights.map(({ h, p }) => {
              const cx = sx(p!.x);
              const cy = sy(p!.y);
              const r = Math.max(4.5, rOf(p!.pop));
              return (
                <g key={h.code}>
                  <circle
                    cx={cx.toFixed(1)}
                    cy={cy.toFixed(1)}
                    r={r.toFixed(2)}
                    fill={h.color}
                    fillOpacity="0.95"
                    stroke="#FFFDF9"
                    strokeWidth="1.6"
                    onPointerEnter={() => setHover({ p: p!, left: (cx / W) * 100, top: (cy / H) * 100 })}
                    onPointerMove={() => setHover({ p: p!, left: (cx / W) * 100, top: (cy / H) * 100 })}
                  />
                  <g pointerEvents="none">
                    <circle cx={cx + r * 0.78} cy={cy - r * 0.78} r="6.6" fill="#241C18" stroke="#FFFDF9" strokeWidth="1.2" />
                    <text x={cx + r * 0.78} y={cy - r * 0.78 + 2.6} textAnchor="middle" fontSize="8" fontWeight="700" fill="#fff">
                      {h.n}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>

        {hover && (
          <div
            className="bub-tip"
            style={{ left: `${Math.min(88, Math.max(12, hover.left))}%`, top: `${Math.max(2, hover.top)}%` }}
            role="status"
          >
            <strong>{highlightMap.get(hover.p.code)?.name ?? hover.p.name}</strong>
            <span>{xTitle}: {fmtValue(hover.p.x, xFmt, locale)}</span>
            <span>{yTitle}: {fmtValue(hover.p.y, yFmt, locale)}</span>
            <span>{t.population}: {fmtPop(hover.p.pop, locale)}</span>
          </div>
        )}
      </div>

      {regions.length > 1 && (
        <ul className="nlegend bub-regions" aria-hidden="true">
          {regions.map((r) => (
            <li key={r}>
              <i style={{ background: regionColors[r] }} />
              <span>{t.regions[r as keyof typeof t.regions] ?? r}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="bub-key" role="table" aria-label={t.highlightsLabel}>
        <div className="bub-key-head" role="row">
          <span role="columnheader">{t.country}</span>
          <span role="columnheader">{xTitle}</span>
          <span role="columnheader">{yTitle}</span>
        </div>
        {highlights.map((h) => {
          const p = points.find((pt) => pt.code === h.code);
          return (
            <div className="bub-key-row" role="row" key={h.code}>
              <span role="cell">
                <i style={{ background: h.color }}>{h.n}</i>
                {h.name}
              </span>
              <span role="cell">{p ? fmtValue(p.x, xFmt, locale) : '—'}</span>
              <span role="cell">{p ? fmtValue(p.y, yFmt, locale) : '—'}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
