import type { Locale } from '@/lib/i18n';
import type { GiniRow } from '@/lib/indicators';

const COLORS: Record<string, string> = {
  cub: '#B3261E',
  chn: '#C28E3C',
  vnm: '#6E7B4B',
  kor: '#C8583E',
  bra: '#5A4636',
  usa: '#241C18',
  ind: '#E0785A',
  rus: '#A3A380',
};

export default function GiniBars({ rows, locale, labels }: { rows: GiniRow[]; locale: Locale; labels: { noData: string; year: string } }) {
  const tag = locale === 'pt' ? 'pt-BR' : 'en-US';
  const max = 60;
  return (
    <div className="gini" role="img" aria-label={labels.noData}>
      {rows.map((r) => {
        const val = r.value;
        return (
          <div className="gini-row" key={r.code}>
            <span className="gini-name">{r.name}</span>
            {val == null ? (
              <div className="gini-track gini-empty">
                <span>{labels.noData}</span>
              </div>
            ) : (
              <div className="gini-track">
                <span
                  className="gini-fill"
                  style={{ width: `${Math.max(2, (val / max) * 100)}%`, background: COLORS[r.code] ?? '#5A4636' }}
                />
              </div>
            )}
            <span className="gini-val">
              {val == null ? '—' : val.toLocaleString(tag, { maximumFractionDigits: 1 })}
              {val != null && r.year && <em> ({r.year})</em>}
            </span>
          </div>
        );
      })}
    </div>
  );
}
