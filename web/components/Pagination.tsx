import Link from 'next/link';
import type { Locale } from '@/lib/i18n';

type Props = {
  page: number;
  pages: number;
  params: Record<string, string | undefined>;
  locale: Locale;
  prevLabel: string;
  nextLabel: string;
};

function hrefFor(locale: Locale, params: Record<string, string | undefined>, page: number): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
  if (page > 1) sp.set('pagina', String(page));
  const qs = sp.toString();
  return `/${locale}/busca${qs ? `?${qs}` : ''}`;
}

export default function Pagination({ page, pages, params, locale, prevLabel, nextLabel }: Props) {
  if (pages <= 1) return null;
  const nums = new Set<number>([1, pages, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((n) => nums.add(n));
  if (page >= pages - 2) [pages - 1, pages - 2, pages - 3].forEach((n) => nums.add(n));
  const list = [...nums].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);

  return (
    <nav className="pagination" aria-label="Pagination">
      {page > 1 ? (
        <Link className="page-btn" href={hrefFor(locale, params, page - 1)} rel="prev">← {prevLabel}</Link>
      ) : (
        <span className="page-btn disabled">← {prevLabel}</span>
      )}
      <div className="page-nums">
        {list.map((n, i) => {
          const prev = list[i - 1];
          const gap = prev !== undefined && n - prev > 1;
          return (
            <span key={n} className="page-num-wrap">
              {gap && <span className="page-gap">…</span>}
              <Link
                href={hrefFor(locale, params, n)}
                className={`page-num${n === page ? ' active' : ''}`}
                aria-current={n === page ? 'page' : undefined}
              >
                {n}
              </Link>
            </span>
          );
        })}
      </div>
      {page < pages ? (
        <Link className="page-btn" href={hrefFor(locale, params, page + 1)} rel="next">{nextLabel} →</Link>
      ) : (
        <span className="page-btn disabled">{nextLabel} →</span>
      )}
    </nav>
  );
}
