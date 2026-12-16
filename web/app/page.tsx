import Link from 'next/link';
import SearchForm from '@/components/SearchForm';
import { getAuthorTotals, getCorpusStats, getFeaturedWorks } from '@/lib/queries';
import {
  AUTHOR_COLORS,
  AUTHOR_TAGLINES,
  authorName,
  authorShort,
  authorSlug,
  compactNumber,
  formatNumber,
  formatYear,
} from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [stats, featured, authorTotals] = await Promise.all([
    getCorpusStats(),
    getFeaturedWorks(6),
    getAuthorTotals(),
  ]);
  const authorMap = new Map(authorTotals.map((a) => [a.author, a]));
  const mainAuthors = ['marx', 'engels', 'marx-engels', 'lenin'].filter((a) => authorMap.has(a));
  const maxAuthorDocs = Math.max(1, ...mainAuthors.map((a) => authorMap.get(a)!.n));

  return (
    <>
      <div className="wrap">
        {/* ---------------- HERO ---------------- */}
        <section className="hero">
          <div className="hero-copy">
            <p className="kicker">Arquivo marxista · corpus full-text · PT + EN</p>
            <h1 className="hero-title">
              Marx, Engels
              <br />
              &amp; <span className="crimson">Lenin</span>
            </h1>
            <p className="hero-lede">
              Um arquivo de pesquisa vivo com as obras, artigos e cartas de Marx, Engels e Lenin
              em português e inglês. Busque em {compactNumber(stats.words)} de palavras, leia os
              textos na íntegra e pergunte ao corpus com respostas citadas.
            </p>
            <SearchForm variant="hero" />
            <div className="hero-cta-row">
              <Link href="/chat" className="btn btn-primary">
                Conversar com o corpus
              </Link>
              <Link href="/estatisticas" className="btn">
                Ver estatísticas
              </Link>
              <Link href="/referencias" className="text-link">
                Referências de coletivos <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>

          <aside className="corpus-card" aria-label="Resumo do corpus">
            <div className="corpus-card-head">
              <span className="kicker">No arquivo agora</span>
              <span className="live-tag">FULL-TEXT</span>
            </div>
            <div className="corpus-big">{formatNumber(stats.documents)}</div>
            <div className="corpus-big-label">documentos indexados</div>
            <dl className="corpus-rows">
              <div>
                <dt>Palavras</dt>
                <dd>{compactNumber(stats.words)}</dd>
              </div>
              <div>
                <dt>Chunks para RAG</dt>
                <dd>{formatNumber(stats.chunks)}</dd>
              </div>
              <div>
                <dt>Idiomas</dt>
                <dd>Português · English</dd>
              </div>
              <div>
                <dt>Período</dt>
                <dd>
                  {stats.yearMin ?? '—'}–{stats.yearMax ?? '—'}
                </dd>
              </div>
            </dl>
            <p className="corpus-foot">Fonte: marxists.org · seções em inglês e português</p>
          </aside>
        </section>

        {/* ---------------- STATS BAND ---------------- */}
        <section className="kpi-band" aria-label="Números do arquivo">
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
            <span className="kpi-num">{mainAuthors.length || stats.authors}</span>
            <span className="kpi-label">autores principais</span>
          </div>
        </section>

        {/* ---------------- FEATURED ---------------- */}
        <section className="section">
          <div className="section-head">
            <div>
              <p className="kicker">01 · Acervo</p>
              <h2 className="section-title">Obras em destaque</h2>
            </div>
            <Link href="/busca" className="text-link section-link">
              Buscar em todo o acervo <span aria-hidden="true">→</span>
            </Link>
          </div>

          {featured.length > 0 ? (
            <div className="feature-grid">
              {featured.map((w, i) => {
                const a = authorSlug(w.author);
                return (
                  <Link href={`/obra/${w.id}`} className="feature-card" key={w.id}>
                    <div className="feature-card-top">
                      <span className="feature-num">{String(i + 1).padStart(2, '0')}</span>
                      <span className={`chip chip-lang chip-small`}>{w.lang.toUpperCase()}</span>
                    </div>
                    <h3 className="feature-title">{w.title}</h3>
                    <p className="feature-author" style={{ color: AUTHOR_COLORS[a] }}>
                      {authorName(w.author)}
                    </p>
                    <div className="feature-foot">
                      <span>{formatYear(w.year)}</span>
                      <span className="dot" aria-hidden="true">·</span>
                      <span>{formatNumber(w.word_count)} palavras</span>
                      <span className="feature-arrow" aria-hidden="true">→</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <p className="empty-note">As obras em destaque aparecerão aqui após a sincronização do corpus.</p>
          )}
        </section>

        {/* ---------------- AUTHORS ---------------- */}
        <section className="section">
          <div className="section-head">
            <div>
              <p className="kicker">02 · Autores</p>
              <h2 className="section-title">Quem está no arquivo</h2>
            </div>
          </div>
          <div className="author-grid">
            {mainAuthors.map((a) => {
              const info = authorMap.get(a)!;
              const color = AUTHOR_COLORS[a];
              const pct = Math.max(6, (info.n / maxAuthorDocs) * 100);
              return (
                <Link href={`/busca?autor=${a}`} className="author-card" key={a}>
                  <div className="author-card-bar" style={{ background: color }} />
                  <p className="kicker" style={{ color }}>
                    {info.n > 0 ? `${compactNumber(info.w)} palavras` : 'sem dados'}
                  </p>
                  <h3 className="author-card-name">{authorShort(a)}</h3>
                  <p className="author-card-tag">{AUTHOR_TAGLINES[a]}</p>
                  <div className="author-card-stat">
                    <span className="author-card-count">{formatNumber(info.n)}</span>
                    <span className="author-card-unit">documentos</span>
                  </div>
                  <div className="author-track" aria-hidden="true">
                    <span style={{ width: `${pct}%`, background: color }} />
                  </div>
                  <span className="author-card-link">
                    Buscar obras <span aria-hidden="true">→</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      </div>

      {/* ---------------- CHAT BAND ---------------- */}
      <section className="chat-band">
        <div className="wrap chat-band-inner">
          <div className="chat-band-copy">
            <p className="kicker kicker-light">03 · Inteligência</p>
            <h2 className="chat-band-title">
              Pergunte ao arquivo.
              <br />
              Receba respostas <span className="chat-band-accent">com fontes.</span>
            </h2>
            <p className="chat-band-text">
              O Chat RAG recupera trechos das obras de Marx, Engels e Lenin e responde citando
              cada passagem — com link direto para o texto completo. Sem respostas soltas, sem
              citações inventadas: cada afirmação aponta para o corpus.
            </p>
            <div className="chat-band-actions">
              <Link href="/chat" className="btn btn-crimson">
                Abrir o Chat RAG <span aria-hidden="true">→</span>
              </Link>
              <Link href="/busca" className="btn btn-outline-light">
                Explorar a busca
              </Link>
            </div>
          </div>
          <div className="chat-band-card" aria-hidden="true">
            <div className="chat-demo-q">O que é a mais-valia em O Capital?</div>
            <div className="chat-demo-a">
              <span className="chat-demo-label">CHAT RAG · RESPOSTA CITADA</span>
              A mais-valia é a diferença entre o valor criado pelo trabalho e o valor pago como
              salário, apropriada pelo capitalista <span className="chat-demo-cite">[1]</span>
              <span className="chat-demo-cite">[2]</span>.
              <div className="chat-demo-src">
                <span>[1] O Capital — Livro I</span>
                <span>[2] Salário, Preço e Lucro</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="wrap">
        {/* ---------------- REFERENCES TEASER ---------------- */}
        <section className="refs-teaser">
          <div className="refs-teaser-copy">
            <p className="kicker">04 · Referências</p>
            <h2 className="section-title">Textos de coletivos e organizações</h2>
            <p>
              Uma seção dedicada a documentos de organizações e coletivos políticos, em inglês,
              tratados como material de referência ao lado das obras clássicas do arquivo.
            </p>
          </div>
          <div className="refs-teaser-side">
            <span className="refs-stamp">EM INGLÊS</span>
            <Link href="/referencias" className="btn">
              Ver referências <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
