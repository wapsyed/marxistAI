import type { Metadata } from 'next';
import Link from 'next/link';
import { getReferences } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Referências',
  description: 'Textos de coletivos e organizações em inglês, como material de referência.',
};

export default async function ReferencesPage() {
  const refs = await getReferences();
  const groups = new Map<string, typeof refs>();
  for (const r of refs) {
    if (!groups.has(r.org)) groups.set(r.org, []);
    groups.get(r.org)!.push(r);
  }

  return (
    <div className="wrap page-wrap">
      <header className="page-head">
        <p className="kicker">03 · Referências</p>
        <h1 className="page-title">Coletivos &amp; organizações</h1>
        <p className="page-lede">
          Textos de coletivos e organizações políticas, em inglês, reunidos como material de
          referência ao lado das obras de Marx, Engels e Lenin. Cada documento é guardado em
          <code className="inline-code"> references/</code> no repositório e indexado na mesma base.
        </p>
      </header>

      {refs.length === 0 ? (
        <section className="refs-empty">
          <div className="refs-empty-main">
            <p className="kicker">Acervo em formação</p>
            <h2 className="section-title">Os primeiros textos chegam em breve</h2>
            <p>
              Esta seção está pronta para receber os documentos de coletivos e organizações.
              Quando os textos forem adicionados, eles aparecerão agrupados por organização,
              com leitor próprio, busca full-text e recuperação para o Chat RAG.
            </p>
            <ul className="refs-plan">
              <li>
                <span className="refs-plan-num">01</span>
                <div>
                  <strong>Organizados por organização</strong>
                  <span>Uma pasta por coletivo em <code className="inline-code">references/&lt;org&gt;/</code>, com metadados de título, data e fonte.</span>
                </div>
              </li>
              <li>
                <span className="refs-plan-num">02</span>
                <div>
                  <strong>Inglês como idioma de trabalho</strong>
                  <span>Todo o material de referência é mantido em inglês, com citação da fonte original.</span>
                </div>
              </li>
              <li>
                <span className="refs-plan-num">03</span>
                <div>
                  <strong>Mesma base, mesma busca</strong>
                  <span>Os textos entram na tabela de referências do Postgres e ficam pesquisáveis junto ao corpus.</span>
                </div>
              </li>
            </ul>
          </div>
          <aside className="refs-empty-aside">
            <span className="refs-stamp refs-stamp-lg">EM INGLÊS</span>
            <p className="corpus-foot">AGUARDANDO TEXTOS</p>
            <div className="refs-empty-actions">
              <Link href="/busca" className="btn btn-sm">Explorar o corpus clássico</Link>
              <Link href="/chat" className="btn btn-sm btn-primary">Abrir o Chat RAG</Link>
            </div>
          </aside>
        </section>
      ) : (
        <div className="refs-groups">
          {[...groups.entries()].map(([org, items]) => (
            <section key={org} className="refs-group">
              <div className="section-head">
                <div>
                  <p className="kicker">Organização</p>
                  <h2 className="section-title section-title-sm">{org}</h2>
                </div>
                <span className="results-page">{items.length} {items.length === 1 ? 'texto' : 'textos'}</span>
              </div>
              <div className="feature-grid">
                {items.map((r, i) => (
                  <Link key={r.slug} href={`/referencias/${r.slug}`} className="feature-card">
                    <div className="feature-card-top">
                      <span className="feature-num">{String(i + 1).padStart(2, '0')}</span>
                      <span className="chip chip-lang chip-small">EN</span>
                    </div>
                    <h3 className="feature-title">{r.title}</h3>
                    <p className="feature-author">{org}</p>
                    <div className="feature-foot">
                      <span>{r.published || 's.d.'}</span>
                      <span className="feature-arrow" aria-hidden="true">→</span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
