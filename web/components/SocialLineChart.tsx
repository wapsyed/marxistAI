import type { Point } from '@/lib/indicators';

export type ChartSeries = { code?: string; name: string; color: string; points: Point[] };

type Props = {
  series: ChartSeries[];
  xDomain: [number, number];
  xTicks: number[];
  yDomain: [number, number];
  yTicks: number[];
  yFormat: (v: number) => string;
  yTitle: string;
  xTitle?: string;
  ariaLabel: string;
  minWidth?: number;
  height?: number;
};

export default function SocialLineChart({
  series,
  xDomain,
  xTicks,
  yDomain,
  yTicks,
  yFormat,
  yTitle,
  xTitle,
  ariaLabel,
  minWidth = 560,
  height = 390,
}: Props) {
  const W = 760;
  const H = height;
  const m = { l: 52, r: 138, t: 28, b: xTitle ? 58 : 40 };
  const sx = (v: number) => m.l + ((v - xDomain[0]) / (xDomain[1] - xDomain[0])) * (W - m.l - m.r);
  const sy = (v: number) => m.t + (1 - (v - yDomain[0]) / (yDomain[1] - yDomain[0])) * (H - m.t - m.b);

  // End labels with vertical collision avoidance.
  const ends = series
    .map((s) => {
      const last = s.points[s.points.length - 1];
      return last ? { name: s.name, color: s.color, x: sx(last[0]), y: sy(last[1]) } : null;
    })
    .filter((v): v is NonNullable<typeof v> => Boolean(v))
    .sort((a, b) => a.y - b.y);
  const minGap = 13;
  const labelY = ends.map((e) => e.y);
  for (let i = 1; i < labelY.length; i++) {
    if (labelY[i] - labelY[i - 1] < minGap) labelY[i] = labelY[i - 1] + minGap;
  }
  if (labelY.length > 1) {
    const overflow = labelY[labelY.length - 1] - (H - m.b);
    if (overflow > 0) {
      for (let i = 0; i < labelY.length; i++) labelY[i] -= overflow;
    }
    for (let i = labelY.length - 2; i >= 0; i--) {
      if (labelY[i + 1] - labelY[i] < minGap) labelY[i] = labelY[i + 1] - minGap;
    }
  }

  return (
    <div className="svg-scroll">
      <svg className="nsvg" viewBox={`0 0 ${W} ${H}`} style={{ minWidth }} role="img" aria-label={ariaLabel}>
        <text x={m.l} y={13} className="nsvg-axistitle">{yTitle}</text>
        {yTicks.map((v) => (
          <g key={v}>
            <line x1={m.l} x2={W - m.r} y1={sy(v)} y2={sy(v)} stroke="#EFE6DA" strokeWidth="1" />
            <text x={m.l - 8} y={sy(v) + 3.5} textAnchor="end" className="nsvg-tick">{yFormat(v)}</text>
          </g>
        ))}
        {xTicks.map((v) => (
          <g key={v}>
            <line x1={sx(v)} x2={sx(v)} y1={H - m.b} y2={H - m.b + 4} stroke="#241C18" strokeWidth="1" />
            <text x={sx(v)} y={H - m.b + 17} textAnchor="middle" className="nsvg-tick">{v}</text>
          </g>
        ))}
        <line x1={m.l} x2={m.l} y1={m.t} y2={H - m.b} stroke="#241C18" strokeWidth="1" />
        <line x1={m.l} x2={W - m.r} y1={H - m.b} y2={H - m.b} stroke="#241C18" strokeWidth="1" />
        {xTitle && (
          <text x={(m.l + W - m.r) / 2} y={H - 9} textAnchor="middle" className="nsvg-axistitle">
            {xTitle}
          </text>
        )}

        {series.map((s) => {
          if (s.points.length < 2) return null;
          const d = s.points
            .map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`)
            .join(' ');
          return <path key={s.name} d={d} fill="none" stroke={s.color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />;
        })}

        {series.map((s) => {
          const last = s.points[s.points.length - 1];
          if (!last) return null;
          return <circle key={s.name} cx={sx(last[0]).toFixed(1)} cy={sy(last[1]).toFixed(1)} r="3.2" fill={s.color} stroke="#FFFDF9" strokeWidth="1.2" />;
        })}

        {ends.map((e, i) => (
          <g key={e.name}>
            <line x1={e.x + 4} x2={W - m.r + 6} y1={e.y} y2={labelY[i]} stroke={e.color} strokeWidth="0.7" opacity="0.6" />
            <text x={W - m.r + 10} y={labelY[i] + 3.5} fontSize="11" fontWeight="600" fill="#241C18">
              {e.name}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
