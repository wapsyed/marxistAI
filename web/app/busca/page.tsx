import type { Metadata } from 'next';
import Link from 'next/link';
import Pagination from '@/components/Pagination';
import ResultCard from '@/components/ResultCard';
import {
  sanitizeSearchParams,
  searchDocuments,
} from '@/lib/queries';
import {
  AUTHOR_ORDER,
  authorName,
  COLLECTION_NAMES,
  formatNumber,
  LANG_NAMES,
} from '@/lib/format';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Busca no corpus',
  description: 'Busca full-text nas obras de Marx, Engels e Lenin em português e inglês.',
};

type SP = Record<string, string | string[] | undefined>;

const SUGGESTIONS = [
  { q: 'luta de classes', label: 'luta de classes' },
  { q: 'mais-valia', label: 'mais-valia' },
  { q: 'materialismo histórico', label: 'materialismo histórico' },
  { q: 'imperialismo', label: 'imperialismo' },
  { q: 'Estado e revolução', label: 'Estado e revolução' },
  { q: 'spectre communism', label: 'spectre communism' },
  { q: 'surplus value', label: 'surplus value' },
  { q: 'dialectics of nature', label: 'dialectics of nature' },
];

export default async function SearchPage({ searchParams }: { searchParams: Promise<SP> }) {
  const raw = await searchParams;
  const params = sanitizeSearchParams(raw);
  const rawPage = Array.isArray(raw.pagina) ? raw.pagina[0] : raw.pagina;
  const page = Math.max(1, Number.parseInt(rawPage || '1', 10) || 1);
  const hasQuery = params.q.trim().length > 0;
  const result = hasQuery ? await searchDocuments(params, page, 10) : null;
  const hasFilters = Boolean(params.author || params.lang || params.collection || params.year);

  const keepParams = {
    q: params.q || undefined,
    autor: params.author,
    idioma: params.lang,
    colecao: params.collection,
    ano: params.year,
  };

  return (
    <div className="wrap page-wrap">
      <header className="page-head">
        <p className="kicker">02 · Busca no corpus</p>
        <h1 className="page-title">Buscar no arquivo</h1>
        <p className="page-lede">
          Busca full-text em documentos de Marx, Engels e Lenin nos dois idiomas. Acentos são
          ignorados automaticamente (<em>revolucao</em> encontra <em>revolução</em>), e os
          trechos mais relevantes aparecem destacados.
        </p>
      </header>

      <form className="search-panel" action="/busca" method="get" role="search">
        <div className="search-row">
          <label className="search-field search-field-large">
            <span className="sr-only">Termo de busca</span>
            <svg className="search-icon" viewBox="0 0 20 20" aria-hidden="true">
              <circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
              <path d="M13 13l4.2 4.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" />
            </svg>
            <input
              type="search"
              name="q"
              defaultValue={params.q}
              placeholder="Ex.: luta de classes, mais-valia, imperialismo…"
              autoComplete="off"
              autoFocus={!hasQuery}
              aria-label="Termo de busca"
            />
          </label>
          <button type="submit" className="btn btn-primary search-submit">
            Buscar
          </button>
        </div>

        <div className="filters-row">
          <label className="filter">
            <span>Autor</span>
            <select name="autor" defaultValue={params.author ?? ''}>
              <option value="">Todos</option>
              {AUTHOR_ORDER.map((a) => (
                <option key={a} value={a}>
                  {authorName(a)}
                </option>
              ))}
            </select>
          </label>
          <label className="filter">
            <span>Idioma</span>
            <select name="idioma" defaultValue={params.lang ?? ''}>
              <option value="">Todos</option>
              {Object.entries(LANG_NAMES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label className="filter">
            <span>Coleção</span>
            <select name="colecao" defaultValue={params.collection ?? ''}>
              <option value="">Todas</option>
              {Object.entries(COLLECTION_NAMES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label className="filter filter-year">
            <span>Ano</span>
            <input type="text" name="ano" inputMode="numeric" pattern="[0-9]{4}" maxLength={4}
              placeholder="1848" defaultValue={params.year ?? ''} />
          </label>
          <div className="filter-actions">
            {hasFilters && (
              <Link
                href={params.q ? `/busca?q=${encodeURIComponent(params.q)}` : '/busca'}
                className="text-link"
              >
                Limpar filtros
              </Link>
            )}
          </div>
        </div>
      </form>

      {!hasQuery && (
        <section className="search-empty">
          <p className="kicker">Sugestões</p>
          <h2 className="section-title section-title-sm">Por onde começar</h2>
          <div className="suggestion-chips">
            {SUGGESTIONS.map((s) => (
              <Link key={s.q} href={`/busca?q=${encodeURIComponent(s.q)}`} className="suggestion-chip">
                {s.label} <span aria-hidden="true">→</span>
              </Link>
            ))}
          </div>
          <div className="howto-grid">
            <div className="howto-card">
              <span className="howto-num">01</span>
              <h3>Busque por conceito</h3>
              <p>Digite termos ou expressões; todos os termos precisam aparecer no documento.</p>
            </div>
            <div className="howto-card">
              <span className="howto-num">02</span>
              <h3>Filtre o recorte</h3>
              <p>Combine autor, idioma, coleção e ano para chegar a um período ou obra específica.</p>
            </div>
            <div className="howto-card">
              <span className="howto-num">03</span>
              <h3>Leia e pergunte</h3>
              <p>Abra a obra no leitor ou leve a pergunta ao Chat RAG para receber respostas com fontes.</p>
            </div>
          </div>
        </section>
      )}

      {result && (
        <section className="results-section" aria-live="polite">
          <div className="results-head">
            <p className="results-count">
              <strong>{formatNumber(result.total)}</strong>{' '}
              {result.total === 1 ? 'resultado' : 'resultados'} para{' '}
              <span className="results-query">“{params.q}”</span>
            </p>
            <p className="results-page">
              {result.pages > 0 ? `Página ${result.page} de ${formatNumber(result.pages)}` : 'Nenhuma página'}
            </p>
          </div>

          {result.rows.length > 0 ? (
            <>
              <div className="results-list">
                {result.rows.map((row, i) => (
                  <ResultCard key={row.id} row={row} index={(result.page - 1) * result.perPage + i + 1} />
                ))}
              </div>
              <Pagination page={result.page} pages={result.pages} params={keepParams} />
            </>
          ) : (
            <div className="no-results">
              <p className="kicker">Sem correspondências</p>
              <h2 className="section-title section-title-sm">Nada encontrado com esses termos</h2>
              <p>
                Tente palavras mais curtas, sinônimos no outro idioma ou remova algum filtro.
                A busca exige que todos os termos apareçam no mesmo documento.
              </p>
              <div className="suggestion-chips">
                {SUGGESTIONS.slice(0, 5).map((s) => (
                  <Link key={s.q} href={`/busca?q=${encodeURIComponent(s.q)}`} className="suggestion-chip">
                    {s.label}
                  </Link>
                ))}
                {hasFilters && (
                  <Link
                    href={params.q ? `/busca?q=${encodeURIComponent(params.q)}` : '/busca'}
                    className="suggestion-chip suggestion-chip-alt"
                  >
                    Remover filtros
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
