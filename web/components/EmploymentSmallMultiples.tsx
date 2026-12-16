import type { Locale } from '@/lib/i18n';
import type { SectorRow } from '@/lib/indicators';

type Item = { code: string; name: string; rows: SectorRow[] };

const COLORS = { agri: '#C28E3C', industry: '#B3261E', services: '#5A4636' };

const W = 220;
const H = 160;
const M = { l: 6, r: 6, t: 8, b: 22 };

function bandPath(rows: SectorRow[], upper: (r: SectorRow) => number, lower: (r: SectorRow) => number): string {
  const x0 = 1991;
  const x1 = 2023;
  const yMax = 100;
  const sx = (y: number) => M.l + ((y - x0) / (x1 - x0)) * (W - M.l - M.r);
  const sy = (v: number) => M.t + (1 - v / yMax) * (H - M.t - M.b);
  const up = rows.map((r) => `${sx(r.year).toFixed(1)},${sy(upper(r)).toFixed(1)}`);
  const low = [...rows].reverse().map((r) => `${sx(r.year).toFixed(1)},${sy(lower(r)).toFixed(1)}`);
  return `M${up.join(' L')} L${low.join(' L')} Z`;
}

export default function EmploymentSmallMultiples({
  data,
  locale,
  labels,
}: {
  data: Item[];
  locale: Locale;
  labels: { agriculture: string; industry: string; services: string };
}) {
  const tag = locale === 'pt' ? 'pt-BR' : 'en-US';
  const pct = (v: number) => `${Math.round(v).toLocaleString(tag)}%`;

  return (
    <div className="emp-wrap">
      <ul className="nlegend emp-legend">
        <li><i style={{ background: COLORS.agri }} /><span>{labels.agriculture}</span></li>
        <li><i style={{ background: COLORS.industry }} /><span>{labels.industry}</span></li>
        <li><i style={{ background: COLORS.services }} /><span>{labels.services}</span></li>
      </ul>
      <div className="emp-grid">
        {data.map((c) => {
          const last = c.rows[c.rows.length - 1];
          return (
            <figure className="emp-cell" key={c.code}>
              <figcaption className="emp-head">
                <span className="emp-name">{c.name}</span>
                <span className="emp-last">{last.year} · {labels.industry} {pct(last.industry)}</span>
              </figcaption>
              <svg className="nsvg emp-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={c.name}>
                {[0, 50, 100].map((v) => (
                  <line
                    key={v}
                    x1={M.l}
                    x2={W - M.r}
                    y1={M.t + (1 - v / 100) * (H - M.t - M.b)}
                    y2={M.t + (1 - v / 100) * (H - M.t - M.b)}
                    stroke={v === 0 ? '#241C18' : '#EFE6DA'}
                    strokeWidth="1"
                  />
                ))}
                <path d={bandPath(c.rows, (r) => r.agri, () => 0)} fill={COLORS.agri} />
                <path d={bandPath(c.rows, (r) => r.agri + r.industry, (r) => r.agri)} fill={COLORS.industry} />
                <path d={bandPath(c.rows, () => 100, (r) => r.agri + r.industry)} fill={COLORS.services} />
                {[1991, 2007, 2023].map((yr) => {
                  const x = M.l + ((yr - 1991) / (2023 - 1991)) * (W - M.l - M.r);
                  return (
                    <text key={yr} x={x} y={H - 5} textAnchor="middle" className="nsvg-tick" style={{ fontSize: 9 }}>
                      {yr}
                    </text>
                  );
                })}
                <text x={M.l + 2} y={M.t + (1 - 0.5) * (H - M.t - M.b) + 3} className="nsvg-tick" style={{ fontSize: 8, fill: '#8A7C70' }}>50%</text>
              </svg>
            </figure>
          );
        })}
      </div>
    </div>
  );
}
