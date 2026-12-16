import type { Locale } from '@/lib/i18n';
import type { UnionPoint } from '@/lib/indicators';

type Props = {
  all: { code: string; name: string; union: number; bargaining: number }[];
  labelled: UnionPoint[];
  locale: Locale;
  labels: {
    xTitle: string;
    yTitle: string;
    country: string;
    union: string;
    bargaining: string;
    years: string;
    equalLine: string;
  };
};

const W = 720;
const H = 416;
const M = { l: 54, r: 22, t: 30, b: 60 };

export default function UnionCoverageChart({ all, labelled, locale, labels }: Props) {
  const tag = locale === 'pt' ? 'pt-BR' : 'en-US';
  const pct = (v: number) => `${v.toLocaleString(tag, { maximumFractionDigits: 1 })}%`;
  const sx = (v: number) => M.l + (v / 100) * (W - M.l - M.r);
  const sy = (v: number) => M.t + (1 - v / 100) * (H - M.t - M.b);
  const labelledCodes = new Set(labelled.map((l) => l.code));
  const ticks = [0, 20, 40, 60, 80, 100];

  return (
    <div>
      <div className="svg-scroll">
        <svg className="nsvg" viewBox={`0 0 ${W} ${H}`} style={{ minWidth: 520 }} role="img" aria-label={`${labels.xTitle} × ${labels.yTitle}`}>
          <text x={M.l} y={15} className="nsvg-axistitle">{labels.yTitle}</text>
          <text x={(M.l + W - M.r) / 2} y={H - 9} textAnchor="middle" className="nsvg-axistitle">{labels.xTitle}</text>
          {ticks.map((v) => (
            <g key={`y${v}`}>
              <line x1={M.l} x2={W - M.r} y1={sy(v)} y2={sy(v)} stroke="#EFE6DA" strokeWidth="1" />
              <text x={M.l - 8} y={sy(v) + 3.5} textAnchor="end" className="nsvg-tick">{v}%</text>
            </g>
          ))}
          {ticks.map((v) => (
            <g key={`x${v}`}>
              <line x1={sx(v)} x2={sx(v)} y1={H - M.b} y2={H - M.b + 4} stroke="#241C18" strokeWidth="1" />
              <text x={sx(v)} y={H - M.b + 17} textAnchor="middle" className="nsvg-tick">{v}%</text>
            </g>
          ))}
          <line x1={M.l} x2={M.l} y1={M.t} y2={H - M.b} stroke="#241C18" strokeWidth="1" />
          <line x1={M.l} x2={W - M.r} y1={H - M.b} y2={H - M.b} stroke="#241C18" strokeWidth="1" />

          <line x1={sx(0)} y1={sy(0)} x2={sx(100)} y2={sy(100)} stroke="#A6968A" strokeWidth="1.2" strokeDasharray="4 4" />
          <text x={sx(46)} y={sy(46) - 7} className="nsvg-ann" textAnchor="middle">{labels.equalLine}</text>

          {all
            .filter((p) => !labelledCodes.has(p.code))
            .map((p) => (
              <circle key={p.code} cx={sx(p.union).toFixed(1)} cy={sy(p.bargaining).toFixed(1)} r="3.2" fill="#A6968A" fillOpacity="0.5">
                <title>{`${p.name}: ${pct(p.union)} / ${pct(p.bargaining)}`}</title>
              </circle>
            ))}

          {labelled.map((p, i) => {
            const cx = sx(p.union);
            const cy = sy(p.bargaining);
            const above = p.bargaining > p.union;
            return (
              <g key={p.code}>
                <circle cx={cx.toFixed(1)} cy={cy.toFixed(1)} r="6.4" fill={above ? '#B3261E' : '#5A4636'} stroke="#FFFDF9" strokeWidth="1.4">
                  <title>{`${p.name}: ${pct(p.union)} / ${pct(p.bargaining)}`}</title>
                </circle>
                <text x={cx} y={cy + 2.7} textAnchor="middle" fontSize="8" fontWeight="700" fill="#fff">{i + 1}</text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="bub-key bub-key-single" role="table" aria-label={labels.country}>
        <div className="bub-key-head" role="row">
          <span role="columnheader">{labels.country}</span>
          <span role="columnheader">{labels.union}</span>
          <span role="columnheader">{labels.bargaining}</span>
        </div>
        {labelled.map((p, i) => (
          <div className="bub-key-row" role="row" key={p.code}>
            <span role="cell"><i style={{ background: p.bargaining > p.union ? '#B3261E' : '#5A4636' }}>{i + 1}</i>{p.name}</span>
            <span role="cell">{pct(p.union)} <em>({p.yearUnion})</em></span>
            <span role="cell">{pct(p.bargaining)} <em>({p.yearBargaining})</em></span>
          </div>
        ))}
      </div>
    </div>
  );
}
