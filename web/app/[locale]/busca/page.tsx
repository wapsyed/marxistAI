import type { Metadata } from 'next';
import Link from 'next/link';
import Pagination from '@/components/Pagination';
import ResultCard from '@/components/ResultCard';
import { IconArrow, IconSearch } from '@/components/Icons';
import { sanitizeSearchParams, searchDocuments } from '@/lib/queries';
import { getDict, localeHref, resolveLocale } from '@/lib/i18n';
import { AUTHOR_ORDER, authorSlug, formatNumberLocale } from '@/lib/format';

export const dynamic = 'force-dynamic';

type SP = Record<string, string | string[] | undefined>;
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<SP> };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  const dict = getDict(locale);
  return { title: dict.search.titleAttr, description: dict.search.lede };
}

export default async function SearchPage({ params, searchParams }: Props) {
  const locale = resolveLocale((await params).locale);
  const dict = getDict(locale);
  const raw = await searchParams;
  const p = sanitizeSearchParams(raw);
  const rawPage = Array.isArray(raw.pagina) ? raw.pagina[0] : raw.pagina;
  const page = Math.max(1, Number.parseInt(rawPage || '1', 10) || 1);
  const hasQuery = p.q.trim().length > 0;
  const result = hasQuery ? await searchDocuments(p, page, 10) : null;
  const hasFilters = Boolean(p.author || p.lang || p.collection || p.year);
  const fmt = (n: number | string | null | undefined) => formatNumberLocale(n, locale);

  const keepParams = {
    q: p.q || undefined,
    autor: p.author,
    idioma: p.lang,
    colecao: p.collection,
    ano: p.year,
  };
  const suggestions = dict.search.suggestions;

  return (
    <div className="wrap page-wrap">
      <header className="page-head">
        <h1 className="page-title">{dict.search.title}</h1>
        <p className="page-lede">{dict.search.lede}</p>
      </header>

      <form className="search-panel" action={localeHref(locale, '/busca')} method="get" role="search">
        <div className="search-row">
          <label className="search-field">
            <span className="sr-only">{dict.nav.search}</span>
            <IconSearch className="search-icon" />
            <input
              type="search"
              name="q"
              defaultValue={p.q}
              placeholder={dict.common.searchPlaceholder}
              autoComplete="off"
              autoFocus={!hasQuery}
              aria-label={dict.nav.search}
            />
          </label>
          <button type="submit" className="btn btn-primary search-submit">
            {dict.common.search}
          </button>
        </div>
        <div className="filters-row">
          <label className="filter">
            <span>{dict.search.filters.author}</span>
            <select name="autor" defaultValue={p.author ?? ''}>
              <option value="">{dict.common.all}</option>
              {AUTHOR_ORDER.map((a) => (
                <option key={a} value={a}>
                  {dict.authors[a as keyof typeof dict.authors]}
                </option>
              ))}
            </select>
          </label>
          <label className="filter">
            <span>{dict.search.filters.language}</span>
            <select name="idioma" defaultValue={p.lang ?? ''}>
              <option value="">{dict.common.all}</option>
              <option value="pt">{dict.langs.pt}</option>
              <option value="en">{dict.langs.en}</option>
            </select>
          </label>
          <label className="filter">
            <span>{dict.search.filters.collection}</span>
            <select name="colecao" defaultValue={p.collection ?? ''}>
              <option value="">{dict.common.allF}</option>
              {Object.entries(dict.collections).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label className="filter filter-year">
            <span>{dict.search.filters.year}</span>
            <input
              type="text"
              name="ano"
              inputMode="numeric"
              pattern="[0-9]{4}"
              maxLength={4}
              placeholder="1848"
              defaultValue={p.year ?? ''}
            />
          </label>
          <div className="filter-actions">
            {hasFilters && (
              <Link
                href={localeHref(locale, p.q ? `/busca?q=${encodeURIComponent(p.q)}` : '/busca')}
                className="text-link"
              >
                {dict.common.clearFilters}
              </Link>
            )}
          </div>
        </div>
      </form>

      {!hasQuery && (
        <section className="search-empty">
          <h2 className="section-title section-title-sm">{dict.search.suggestionsTitle}</h2>
          <div className="suggestion-chips">
            {suggestions.map((s) => (
              <Link
                key={s.q}
                href={localeHref(locale, `/busca?q=${encodeURIComponent(s.q)}`)}
                className="suggestion-chip"
              >
                {s.label} <IconArrow size={12} />
              </Link>
            ))}
          </div>
        </section>
      )}

      {result && (
        <section className="results-section" aria-live="polite">
          <div className="results-head">
            <p className="results-count">
              {dict.search.resultsFor(fmt(result.total), p.q)}
            </p>
            <p className="results-page">
              {result.pages > 0 ? dict.search.pageOf(result.page, fmt(result.pages)) : '0'}
            </p>
          </div>

          {result.rows.length > 0 ? (
            <>
              <div className="results-list">
                {result.rows.map((row, i) => (
                  <ResultCard
                    key={row.id}
                    row={row}
                    index={(result.page - 1) * result.perPage + i + 1}
                    locale={locale}
                  />
                ))}
              </div>
              <Pagination
                page={result.page}
                pages={result.pages}
                params={keepParams}
                locale={locale}
                prevLabel={dict.search.prev}
                nextLabel={dict.search.next}
              />
            </>
          ) : (
            <div className="empty-panel">
              <h2 className="section-title section-title-sm">{dict.search.noResultsTitle}</h2>
              <p>{dict.search.noResultsText}</p>
              <div className="suggestion-chips">
                {suggestions.slice(0, 5).map((s) => (
                  <Link
                    key={s.q}
                    href={localeHref(locale, `/busca?q=${encodeURIComponent(s.q)}`)}
                    className="suggestion-chip"
                  >
                    {s.label}
                  </Link>
                ))}
                {hasFilters && (
                  <Link
                    href={localeHref(locale, p.q ? `/busca?q=${encodeURIComponent(p.q)}` : '/busca')}
                    className="suggestion-chip suggestion-chip-alt"
                  >
                    {dict.search.removeFilters}
                  </Link>
                )}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
