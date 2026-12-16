import Link from 'next/link';

type Props = {
  page: number;
  pages: number;
  params: Record<string, string | undefined>;
};

function hrefFor(params: Record<string, string | undefined>, page: number): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v) sp.set(k, v);
  }
  if (page > 1) sp.set('pagina', String(page));
  const qs = sp.toString();
  return qs ? `/busca?${qs}` : '/busca';
}

export default function Pagination({ page, pages, params }: Props) {
  if (pages <= 1) return null;
  const nums = new Set<number>([1, pages, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((n) => nums.add(n));
  if (page >= pages - 2) [pages - 1, pages - 2, pages - 3].forEach((n) => nums.add(n));
  const list = [...nums].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);

  return (
    <nav className="pagination" aria-label="Paginação">
      {page > 1 ? (
        <Link className="page-btn" href={hrefFor(params, page - 1)} rel="prev">← Anterior</Link>
      ) : (
        <span className="page-btn disabled">← Anterior</span>
      )}
      <div className="page-nums">
        {list.map((n, i) => {
          const prev = list[i - 1];
          const gap = prev !== undefined && n - prev > 1;
          return (
            <span key={n} className="page-num-wrap">
              {gap && <span className="page-gap">…</span>}
              <Link
                href={hrefFor(params, n)}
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
        <Link className="page-btn" href={hrefFor(params, page + 1)} rel="next">Próxima →</Link>
      ) : (
        <span className="page-btn disabled">Próxima →</span>
      )}
    </nav>
  );
}
