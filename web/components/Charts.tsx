import { compactNumber, formatNumber } from '@/lib/format';

export type BarItem = {
  label: string;
  value: number;
  sub?: string;
  color?: string;
};

export function HorizontalBars({ items, unit = 'documentos' }: { items: BarItem[]; unit?: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  const palette = ['#B81D24', '#0F2B4C', '#0072B2', '#AE7EB8', '#4BA1D4', '#D4A359', '#8A99A8'];
  return (
    <div className="hbars" role="img" aria-label={`Distribuição por ${unit}`}>
      {items.map((item, i) => {
        const pct = Math.max(1.5, (item.value / max) * 100);
        const color = item.color ?? palette[i % palette.length];
        return (
          <div className="hbar-row" key={item.label}>
            <div className="hbar-head">
              <span className="hbar-label">{item.label}</span>
              <span className="hbar-value">
                {formatNumber(item.value)} <span>{unit}</span>
                {item.sub ? <em> · {item.sub}</em> : null}
              </span>
            </div>
            <div className="hbar-track">
              <div className="hbar-fill" style={{ width: `${pct}%`, background: color }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export type DecadePoint = { decade: number; n: number };

export function DecadeChart({ data }: { data: DecadePoint[] }) {
  if (!data.length) return <p className="chart-empty">Sem dados por década.</p>;
  const map = new Map(data.map((d) => [d.decade, d.n]));
  const first = Math.floor(Math.min(...data.map((d) => d.decade)) / 10) * 10;
  const last = Math.floor(Math.max(...data.map((d) => d.decade)) / 10) * 10;
  const decades: DecadePoint[] = [];
  for (let d = first; d <= last; d += 10) decades.push({ decade: d, n: map.get(d) ?? 0 });
  const max = Math.max(1, ...decades.map((d) => d.n));
  const maxDecade = decades.reduce((a, b) => (b.n > a.n ? b : a), decades[0]);

  return (
    <div className="decade-chart">
      <div className="decade-plot" role="img" aria-label="Documentos por década">
        <div className="decade-gridline" style={{ bottom: '50%' }} aria-hidden="true" />
        {decades.map((d) => {
          const h = d.n === 0 ? 0 : Math.max(2, (d.n / max) * 100);
          const isMax = d.decade === maxDecade.decade;
          const showLabel = d.decade % 50 === 0 || (d.decade - first < 10);
          return (
            <div className="dec-col" key={d.decade} title={`${d.decade}s: ${formatNumber(d.n)} documentos`}>
              <div className="dec-bar-wrap">
                {isMax && <span className="dec-peak">{compactNumber(d.n)}</span>}
                <div
                  className={`dec-bar${isMax ? ' is-peak' : ''}`}
                  style={{ height: `${h}%` }}
                />
              </div>
              <span className="dec-label">{showLabel ? d.decade : ''}</span>
            </div>
          );
        })}
      </div>
      <p className="chart-note">
        Documentos por década de publicação (década que concentra mais títulos em <span className="crimson">crimson</span>).
      </p>
    </div>
  );
}

export function MiniBars({ values, color = '#B81D24' }: { values: number[]; color?: string }) {
  const max = Math.max(1, ...values);
  return (
    <div className="mini-bars" aria-hidden="true">
      {values.map((v, i) => (
        <span key={i} style={{ height: `${Math.max(10, (v / max) * 100)}%`, background: color }} />
      ))}
    </div>
  );
}
