import type { Metadata } from 'next';
import Link from 'next/link';
import { DecadeChart, HorizontalBars, type BarItem } from '@/components/Charts';
import { getCorpusStats, getTopWorks } from '@/lib/queries';
import {
  AUTHOR_COLORS,
  authorName,
  authorShort,
  authorSlug,
  collectionName,
  compactNumber,
  formatNumber,
  formatYear,
} from '@/lib/format';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Estatísticas',
  description: 'Painel quantitativo do corpus: documentos, palavras, autores, idiomas e décadas.',
};

export default async function StatsPage() {
  const [stats, topWorks] = await Promise.all([getCorpusStats(), getTopWorks(10)]);

  const authorBars: BarItem[] = stats.byAuthor
    .filter((a) => a.n > 0)
    .map((a) => ({
      label: authorName(a.author),
      value: a.n,
      sub: `${compactNumber(a.w)} palavras`,
      color: AUTHOR_COLORS[authorSlug(a.author)],
    }));

  const langBars: BarItem[] = stats.byLang.map((l) => ({
    label: l.lang === 'pt' ? 'Português' : l.lang === 'en' ? 'English' : l.lang,
    value: l.n,
    sub: `${compactNumber(l.w)} palavras`,
    color: l.lang === 'pt' ? '#0072B2' : '#0F2B4C',
  }));

  const collBars: BarItem[] = stats.byCollection.map((c) => ({
    label: collectionName(c.collection),
    value: c.n,
    sub: `${compactNumber(c.w)} palavras`,
  }));

  const coverage = stats.documents ? Math.round((stats.embedded / stats.chunks) * 100) : 0;

  return (
    <div className="wrap page-wrap">
      <header className="page-head">
        <p className="kicker">04 · Estatísticas</p>
        <h1 className="page-title">O arquivo em números</h1>
        <p className="page-lede">
          Um retrato quantitativo do corpus: quantos documentos, quantas palavras, como se
          distribuem entre autores, idiomas, coleções e décadas de publicação.
        </p>
      </header>

      <section className="kpi-band kpi-band-stats" aria-label="Indicadores do corpus">
        <div className="kpi">
          <span className="kpi-num">{formatNumber(stats.documents)}</span>
          <span className="kpi-label">documentos</span>
        </div>
        <div className="kpi">
          <span className="kpi-num">{compactNumber(stats.words)}</span>
          <span className="kpi-label">palavras</span>
        </div>
        <div className="kpi">
          <span className="kpi-num">{formatNumber(stats.chunks)}</span>
          <span className="kpi-label">chunks para RAG</span>
        </div>
        <div className="kpi">
          <span className="kpi-num">{stats.authors}</span>
          <span className="kpi-label">autores</span>
        </div>
        <div className="kpi">
          <span className="kpi-num">{stats.languages}</span>
          <span className="kpi-label">idiomas</span>
        </div>
        <div className="kpi">
          <span className="kpi-num kpi-num-range">
            {stats.yearMin ?? '—'}–{stats.yearMax ?? '—'}
          </span>
          <span className="kpi-label">período coberto</span>
        </div>
      </section>

      <section className="stats-grid">
        <article className="chart-card">
          <div className="chart-head">
            <div>
              <p className="kicker">01 · Autoria</p>
              <h2 className="chart-title">Documentos por autor</h2>
            </div>
          </div>
          <HorizontalBars items={authorBars} />
          <p className="chart-note">
            Atribuição feita pelos metadados e pelo cabeçalho de cada página; &ldquo;Marx &amp; Engels&rdquo;
            reúne obras escritas em parceria.
          </p>
        </article>

        <article className="chart-card">
          <div className="chart-head">
            <div>
              <p className="kicker">02 · Idioma</p>
              <h2 className="chart-title">Português &amp; inglês</h2>
            </div>
          </div>
          <HorizontalBars items={langBars} />
          <div className="lang-split">
            {stats.byLang.map((l, i) => {
              const pct = stats.documents ? (l.n / stats.documents) * 100 : 0;
              const colors = ['#0F2B4C', '#0072B2'];
              return (
                <div key={l.lang} className="lang-split-row">
                  <span className="lang-split-label">{l.lang === 'pt' ? 'PT' : 'EN'}</span>
                  <div className="lang-split-track">
                    <span style={{ width: `${pct}%`, background: colors[i % colors.length] }} />
                  </div>
                  <span className="lang-split-pct">{pct.toFixed(1).replace('.', ',')}%</span>
                </div>
              );
            })}
          </div>
          <p className="chart-note">Participação de cada idioma no total de documentos.</p>
        </article>

        <article className="chart-card">
          <div className="chart-head">
            <div>
              <p className="kicker">03 · Coleções</p>
              <h2 className="chart-title">Documentos por coleção</h2>
            </div>
          </div>
          <HorizontalBars items={collBars} />
          <p className="chart-note">Quatro coleções coletadas do Marxists Internet Archive.</p>
        </article>

        <article className="chart-card">
          <div className="chart-head">
            <div>
              <p className="kicker">04 · RAG</p>
              <h2 className="chart-title">Cobertura de embeddings</h2>
            </div>
          </div>
          <div className="embed-stat">
            <span className="embed-big">{coverage}%</span>
            <span className="embed-sub">
              {formatNumber(stats.embedded)} de {formatNumber(stats.chunks)} chunks com vetor semântico
            </span>
          </div>
          <div className="embed-track" aria-hidden="true">
            <span style={{ width: `${Math.max(coverage, 1)}%` }} />
          </div>
          <p className="chart-note">
            {coverage === 100
              ? 'Todos os chunks têm embedding: a recuperação semântica do Chat RAG está ativa.'
              : 'Enquanto os embeddings não são gerados, o Chat RAG usa recuperação lexical (full-text) como fallback.'}
          </p>
        </article>

        <article className="chart-card chart-card-wide">
          <div className="chart-head">
            <div>
              <p className="kicker">05 · Cronologia</p>
              <h2 className="chart-title">Documentos por década</h2>
            </div>
            <span className="chart-badge">1800 — 2009</span>
          </div>
          <DecadeChart data={stats.decades} />
        </article>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <p className="kicker">06 · Extensão</p>
            <h2 className="section-title section-title-sm">As dez obras mais extensas</h2>
          </div>
          <Link href="/busca" className="text-link section-link">Ir para a busca →</Link>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Obra</th>
                <th>Autor</th>
                <th>Idioma</th>
                <th>Ano</th>
                <th className="num">Palavras</th>
              </tr>
            </thead>
            <tbody>
              {topWorks.map((w, i) => {
                const a = authorSlug(w.author);
                return (
                  <tr key={w.id}>
                    <td className="mono muted">{String(i + 1).padStart(2, '0')}</td>
                    <td>
                      <Link href={`/obra/${w.id}`} className="table-title">{w.title}</Link>
                    </td>
                    <td>
                      <span className={`author-dot author-${a}`} aria-hidden="true" />
                      {authorShort(w.author)}
                    </td>
                    <td><span className="chip chip-lang chip-small">{w.lang.toUpperCase()}</span></td>
                    <td>{formatYear(w.year)}</td>
                    <td className="num mono">{formatNumber(w.word_count)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="chart-note table-note">
          Dados sincronizados do SQLite local para o Neon Postgres a cada execução do script de sincronização.
        </p>
      </section>
    </div>
  );
}
