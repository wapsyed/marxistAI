'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { getDict, localeHref, type Locale } from '@/lib/i18n';
import { assetPath } from '@/lib/paths';
import type { CatalogRow } from '@/lib/corpus-types';
import { authorSlug, formatNumberLocale, formatYear } from '@/lib/format';
import { IconArrow, IconExternal, IconSearch } from '@/components/Icons';

type Facet = { key: string; n: number };
export type ExplorerFacets = {
  authors: Facet[];
  sources: Facet[];
  langs: Facet[];
  collections: Facet[];
  total: number;
};

type PagefindData = {
  url: string;
  excerpt: string;
  plain_excerpt?: string;
  meta: Record<string, string>;
};
type PagefindResult = { data: () => Promise<PagefindData> };
type PagefindModule = {
  search: (
    q: string,
    opts?: { filters?: Record<string, string> },
  ) => Promise<{ results: PagefindResult[] }>;
};

// Avoid bundler static analysis of a runtime, basePath-aware ESM import.
const dynamicImport = new Function('p', 'return import(p)') as (p: string) => Promise<unknown>;

let pagefindPromise: Promise<PagefindModule | null> | null = null;
function loadPagefind(): Promise<PagefindModule | null> {
  if (!pagefindPromise) {
    pagefindPromise = dynamicImport(assetPath('/pagefind/pagefind.js'))
      .then((m) => ((m as { default?: PagefindModule }).default ?? (m as PagefindModule)))
      .catch(() => null);
  }
  return pagefindPromise;
}

let catalogPromise: Promise<CatalogRow[]> | null = null;
function loadCatalog(): Promise<CatalogRow[]> {
  if (!catalogPromise) {
    catalogPromise = fetch(assetPath('/corpus/catalog.json'))
      .then((r) => {
        if (!r.ok) throw new Error('catalog');
        return r.json();
      })
      .catch(() => {
        catalogPromise = null;
        return [];
      });
  }
  return catalogPromise;
}

const SOURCE_NAMES: Record<string, string> = {
  'marxists.org': 'Marxists Internet Archive',
};
function sourceName(key: string, dict: ReturnType<typeof getDict>): string {
  if (key === 'marxists.org') return 'Marxists Internet Archive';
  return SOURCE_NAMES[key] ?? key;
}

const PER_PAGE = 12;

type QueryState = {
  q: string;
  autor: string;
  fonte: string;
  idioma: string;
  colecao: string;
  ano: string;
  pagina: number;
};

export default function CatalogExplorer({ locale, facets }: { locale: Locale; facets: ExplorerFacets }) {
  const dict = getDict(locale);
  const r = dict.references;
  const router = useRouter();
  const sp = useSearchParams();
  const fmt = (n: number) => formatNumberLocale(n, locale);
  const tag = locale === 'pt' ? 'pt-BR' : 'en-US';

  const authorKeys = useMemo(() => new Set(facets.authors.map((a) => a.key)), [facets]);
  const sourceKeys = useMemo(() => new Set(facets.sources.map((a) => a.key)), [facets]);
  const langKeys = useMemo(() => new Set(facets.langs.map((a) => a.key)), [facets]);
  const collectionKeys = useMemo(() => new Set(facets.collections.map((a) => a.key)), [facets]);

  const raw = useMemo<QueryState>(() => {
    const pick = (k: string) => (sp.get(k) ?? '').trim();
    const autor = pick('autor');
    const fonte = pick('fonte');
    const idioma = pick('idioma');
    const colecao = pick('colecao');
    const anoRaw = pick('ano');
    const pag = Number.parseInt(pick('pagina') || '1', 10);
    return {
      q: pick('q').slice(0, 300),
      autor: authorKeys.has(autor) ? autor : '',
      fonte: sourceKeys.has(fonte) ? fonte : '',
      idioma: langKeys.has(idioma) ? idioma : '',
      colecao: collectionKeys.has(colecao) ? colecao : '',
      ano: /^\d{4}$/.test(anoRaw) ? anoRaw : '',
      pagina: Number.isFinite(pag) && pag > 0 ? Math.min(pag, 500) : 1,
    };
  }, [sp, authorKeys, sourceKeys, langKeys, collectionKeys]);

  const [qInput, setQInput] = useState(raw.q);
  useEffect(() => setQInput(raw.q), [raw.q]);

  const hasQuery = raw.q.length > 0;
  const hasFilters = Boolean(raw.autor || raw.fonte || raw.idioma || raw.colecao || raw.ano);

  function makeHref(next: Partial<QueryState>, resetPage = true): string {
    const state: QueryState = { ...raw, ...next };
    const p = new URLSearchParams();
    if (state.q) p.set('q', state.q);
    if (state.autor) p.set('autor', state.autor);
    if (state.fonte) p.set('fonte', state.fonte);
    if (state.idioma) p.set('idioma', state.idioma);
    if (state.colecao) p.set('colecao', state.colecao);
    if (state.ano) p.set('ano', state.ano);
    const page = resetPage && next.pagina == null ? 1 : state.pagina;
    if (page > 1) p.set('pagina', String(page));
    const qs = p.toString();
    return `${localeHref(locale, '/referencias/')}${qs ? `?${qs}` : ''}`;
  }

  function go(next: Partial<QueryState>) {
    router.push(makeHref(next));
  }

  // ---- Search results (Pagefind, client-side) ----------------------------
  const [searchState, setSearchState] = useState<{
    key: string;
    loading: boolean;
    unavailable: boolean;
    total: number;
    items: PagefindData[];
  }>({ key: '', loading: false, unavailable: false, total: 0, items: [] });

  const searchKey = JSON.stringify([raw.q, raw.autor, raw.fonte, raw.idioma, raw.colecao, raw.ano, raw.pagina]);

  useEffect(() => {
    if (!hasQuery) return;
    let cancelled = false;
    setSearchState((s) => ({ ...s, loading: true, key: searchKey }));
    (async () => {
      const pf = await loadPagefind();
      if (cancelled) return;
      if (!pf) {
        setSearchState({ key: searchKey, loading: false, unavailable: true, total: 0, items: [] });
        return;
      }
      const filters: Record<string, string> = {};
      if (raw.autor) filters.author = raw.autor;
      if (raw.fonte) filters.source = raw.fonte;
      if (raw.idioma) filters.lang = raw.idioma;
      if (raw.colecao) filters.collection = raw.colecao;
      if (raw.ano) filters.year = raw.ano;
      try {
        const search = await pf.search(raw.q, { filters });
        if (cancelled) return;
        const total = search.results.length;
        const start = (raw.pagina - 1) * PER_PAGE;
        const slice = search.results.slice(start, start + PER_PAGE);
        const items = await Promise.all(slice.map((x) => x.data()));
        if (cancelled) return;
        setSearchState({ key: searchKey, loading: false, unavailable: false, total, items });
      } catch {
        if (!cancelled) setSearchState({ key: searchKey, loading: false, unavailable: true, total: 0, items: [] });
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchKey, hasQuery]);

  // ---- Catalogue browse (no text query) ----------------------------------
  const [catalog, setCatalog] = useState<{
    key: string;
    loading: boolean;
    error: boolean;
    total: number;
    items: CatalogRow[];
  }>({ key: '', loading: false, error: false, total: 0, items: [] });

  const browseKey = JSON.stringify([raw.autor, raw.fonte, raw.idioma, raw.colecao, raw.ano, raw.pagina]);

  useEffect(() => {
    if (hasQuery) return;
    let cancelled = false;
    setCatalog((s) => ({ ...s, loading: true, key: browseKey }));
    loadCatalog().then((rows) => {
      if (cancelled) return;
      if (!rows.length) {
        setCatalog({ key: browseKey, loading: false, error: true, total: 0, items: [] });
        return;
      }
      const filtered = rows.filter((row) => {
        if (raw.autor && row[2] !== raw.autor) return false;
        if (raw.fonte && row[5] !== raw.fonte) return false;
        if (raw.idioma && row[3] !== raw.idioma) return false;
        if (raw.colecao && row[4] !== raw.colecao) return false;
        if (raw.ano && String(row[6] ?? '') !== raw.ano) return false;
        return true;
      });
      filtered.sort((a, b) => b[7] - a[7] || a[0] - b[0]);
      const start = (raw.pagina - 1) * PER_PAGE;
      setCatalog({
        key: browseKey,
        loading: false,
        error: false,
        total: filtered.length,
        items: filtered.slice(start, start + PER_PAGE),
      });
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [browseKey, hasQuery]);

  const authorLabel = (code: string) =>
    dict.authors[code as keyof typeof dict.authors] ?? dict.authorsShort[code as keyof typeof dict.authorsShort] ?? code;
  const langLabel = (code: string) => dict.langs[code as keyof typeof dict.langs] ?? code.toUpperCase();
  const collectionLabel = (code: string) => dict.collections[code as keyof typeof dict.collections] ?? code;
  const yearLabel = (y: number | null) => formatYear(y, dict.common.yearUnknown);

  const total = hasQuery ? searchState.total : catalog.total;
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const loading = hasQuery ? searchState.loading : catalog.loading;
  const unavailable = hasQuery && searchState.unavailable;
  const catalogError = !hasQuery && catalog.error;
  const items: { data: PagefindData }[] | null = hasQuery
    ? searchState.items.map((d) => ({ data: d }))
    : null;

  return (
    <div className="catalog">
      <form
        className="search-panel"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          go({ q: qInput.trim() });
        }}
      >
        <div className="search-row">
          <label className="search-field">
            <span className="sr-only">{dict.common.search}</span>
            <IconSearch className="search-icon" />
            <input
              type="search"
              name="q"
              value={qInput}
              onChange={(e) => setQInput(e.target.value)}
              placeholder={dict.common.searchPlaceholder}
              autoComplete="off"
              aria-label={dict.common.search}
            />
          </label>
          <button type="submit" className="btn btn-primary search-submit">
            {dict.common.search}
          </button>
        </div>
        <div className="filters-row">
          <label className="filter">
            <span>{r.filters.author}</span>
            <select name="autor" value={raw.autor} onChange={(e) => go({ autor: e.target.value })}>
              <option value="">{dict.common.all}</option>
              {facets.authors.map((a) => (
                <option key={a.key} value={a.key}>
                  {authorLabel(a.key)} ({fmt(a.n)})
                </option>
              ))}
            </select>
          </label>
          <label className="filter">
            <span>{r.filters.source}</span>
            <select name="fonte" value={raw.fonte} onChange={(e) => go({ fonte: e.target.value })}>
              <option value="">{dict.common.allF}</option>
              {facets.sources.map((s) => (
                <option key={s.key} value={s.key}>
                  {sourceName(s.key, dict)} ({fmt(s.n)})
                </option>
              ))}
            </select>
          </label>
          <label className="filter">
            <span>{r.filters.language}</span>
            <select name="idioma" value={raw.idioma} onChange={(e) => go({ idioma: e.target.value })}>
              <option value="">{dict.common.all}</option>
              {facets.langs.map((l) => (
                <option key={l.key} value={l.key}>
                  {langLabel(l.key)} ({fmt(l.n)})
                </option>
              ))}
            </select>
          </label>
          <label className="filter">
            <span>{r.filters.collection}</span>
            <select name="colecao" value={raw.colecao} onChange={(e) => go({ colecao: e.target.value })}>
              <option value="">{dict.common.allF}</option>
              {facets.collections.map((c) => (
                <option key={c.key} value={c.key}>
                  {collectionLabel(c.key)} ({fmt(c.n)})
                </option>
              ))}
            </select>
          </label>
          <label className="filter filter-year">
            <span>{r.filters.year}</span>
            <input
              type="text"
              name="ano"
              inputMode="numeric"
              pattern="[0-9]{4}"
              maxLength={4}
              placeholder="1848"
              key={`ano-${raw.ano}`}
              defaultValue={raw.ano}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  const v = (e.target as HTMLInputElement).value.trim();
                  go({ ano: /^\d{4}$/.test(v) ? v : '' });
                }
              }}
              onBlur={(e) => {
                const v = e.target.value.trim();
                const clean = /^\d{4}$/.test(v) ? v : '';
                if (clean !== raw.ano) go({ ano: clean });
              }}
              aria-label={r.filters.year}
            />
          </label>
          {hasFilters && (
            <div className="filter-actions">
              <Link href={makeHref({ autor: '', fonte: '', idioma: '', colecao: '', ano: '' })} className="text-link">
                {dict.common.clearFilters}
              </Link>
            </div>
          )}
        </div>
      </form>

      {!hasQuery && !hasFilters && (
        <section className="search-empty">
          <h2 className="section-title section-title-sm">{dict.search.suggestionsTitle}</h2>
          <div className="suggestion-chips">
            {dict.search.suggestions.map((s) => (
              <Link
                key={s.q}
                href={`${localeHref(locale, '/referencias/')}?q=${encodeURIComponent(s.q)}`}
                className="suggestion-chip"
              >
                {s.label} <IconArrow size={12} />
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="results-section" aria-live="polite">
        <div className="results-head">
          <p className="results-count">
            {hasQuery
              ? r.resultsFor(fmt(total), raw.q)
              : r.browseCount(fmt(total))}
          </p>
          <p className="results-page">{total > 0 ? r.pageOf(raw.pagina, fmt(pages)) : '0'}</p>
        </div>

        {loading ? (
          <p className="empty-note">{hasQuery ? r.loading : r.loadingCatalog}</p>
        ) : unavailable ? (
          <div className="empty-panel">
            <h2 className="section-title section-title-sm">{r.searchUnavailable}</h2>
            <p>{r.noResultsText}</p>
          </div>
        ) : catalogError ? (
          <div className="empty-panel">
            <h2 className="section-title section-title-sm">{r.catalogError}</h2>
          </div>
        ) : total === 0 ? (
          <div className="empty-panel">
            <h2 className="section-title section-title-sm">{r.noResultsTitle}</h2>
            <p>{r.noResultsText}</p>
            <div className="suggestion-chips">
              {dict.search.suggestions.slice(0, 5).map((s) => (
                <Link
                  key={s.q}
                  href={`${localeHref(locale, '/referencias/')}?q=${encodeURIComponent(s.q)}`}
                  className="suggestion-chip"
                >
                  {s.label}
                </Link>
              ))}
              {(hasFilters || hasQuery) && (
                <Link
                  href={localeHref(locale, '/referencias/')}
                  className="suggestion-chip suggestion-chip-alt"
                >
                  {r.removeFilters}
                </Link>
              )}
            </div>
          </div>
        ) : hasQuery && items ? (
          <div className="results-list">
            {items.map((it, i) => {
              const d = it.data;
              const id = Number(d.meta.id);
              const author = d.meta.author || 'unknown';
              const a = authorSlug(author);
              const href = localeHref(locale, `/obra/?id=${id}`);
              return (
                <article className="result-card" key={id}>
                  <div className="meta-row">
                    <span className={`chip author-${a}`}>{authorLabel(author)}</span>
                    <span className="chip chip-lang">{(d.meta.lang || '').toUpperCase()}</span>
                    <span className="chip chip-plain">{yearLabel(d.meta.year ? Number(d.meta.year) : null)}</span>
                    <span className="chip chip-ghost">{collectionLabel(d.meta.collection || '')}</span>
                  </div>
                  <h2 className="result-title">
                    <Link href={href}>{d.meta.title || `#${id}`}</Link>
                  </h2>
                  {d.meta.heading && <p className="reader-subtitle">{d.meta.heading}</p>}
                  <p
                    className="result-snippet"
                    dangerouslySetInnerHTML={{ __html: d.excerpt || d.plain_excerpt || '' }}
                  />
                  <div className="result-footer">
                    <span className="result-meta">
                      {(raw.pagina - 1) * PER_PAGE + i + 1}. {fmt(Number(d.meta.words) || 0)} {dict.common.words}
                    </span>
                    {d.meta.orig && (
                      <a className="result-source" href={d.meta.orig} target="_blank" rel="noreferrer">
                        {dict.common.originalSource} <IconExternal size={12} />
                      </a>
                    )}
                    <Link className="result-read" href={href}>
                      {r.readWork} <IconArrow size={13} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="results-list">
            {catalog.items.map((row, i) => {
              const [id, title, author, lang, collection, source, year, words] = row;
              const a = authorSlug(author);
              const href = localeHref(locale, `/obra/?id=${id}`);
              return (
                <article className="result-card" key={id}>
                  <div className="meta-row">
                    <span className={`chip author-${a}`}>{authorLabel(author)}</span>
                    <span className="chip chip-lang">{lang.toUpperCase()}</span>
                    <span className="chip chip-plain">{yearLabel(year)}</span>
                    <span className="chip chip-ghost">{collectionLabel(collection)}</span>
                    {source && source !== 'marxists.org' && (
                      <span className="chip chip-ghost">{sourceName(source, dict)}</span>
                    )}
                  </div>
                  <h2 className="result-title">
                    <Link href={href}>{title}</Link>
                  </h2>
                  <div className="result-footer">
                    <span className="result-meta">
                      {(raw.pagina - 1) * PER_PAGE + i + 1}. {fmt(words)} {dict.common.words}
                    </span>
                    <Link className="result-read" href={href}>
                      {r.readWork} <IconArrow size={13} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {total > PER_PAGE && !loading && !unavailable && !catalogError && (
          <nav className="pagination" aria-label={r.pageOf(raw.pagina, fmt(pages))}>
            {raw.pagina > 1 ? (
              <Link className="btn btn-sm" href={makeHref({ pagina: raw.pagina - 1 })}>
                {r.prev}
              </Link>
            ) : (
              <span className="btn btn-sm is-disabled" aria-disabled="true">{r.prev}</span>
            )}
            <span className="pagination-info">{r.pageOf(raw.pagina, fmt(pages))}</span>
            {raw.pagina < pages ? (
              <Link className="btn btn-sm" href={makeHref({ pagina: raw.pagina + 1 })}>
                {r.next}
              </Link>
            ) : (
              <span className="btn btn-sm is-disabled" aria-disabled="true">{r.next}</span>
            )}
          </nav>
        )}
      </section>
    </div>
  );
}
