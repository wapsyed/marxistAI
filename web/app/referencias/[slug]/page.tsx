import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getReference } from '@/lib/queries';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const ref = await getReference(slug);
  return { title: ref ? ref.title : 'Referência não encontrada' };
}

export default async function ReferencePage({ params }: Props) {
  const { slug } = await params;
  const ref = await getReference(slug);
  if (!ref) notFound();
  const paragraphs = ref.body.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);

  return (
    <div className="wrap page-wrap">
      <nav className="reader-top" aria-label="Trilha de navegação">
        <Link href="/referencias" className="text-link">← Referências</Link>
        <span className="crumb-sep" aria-hidden="true">/</span>
        <span className="reader-crumb">{ref.org}</span>
      </nav>

      <div className="reader-grid">
        <article className="reader-article">
          <header className="reader-header">
            <p className="kicker">Referência · {ref.org}</p>
            <h1 className="reader-title">{ref.title}</h1>
            <div className="meta-row">
              <span className="chip chip-author author-lenin">{ref.org}</span>
              {ref.published && <span className="chip chip-plain">{ref.published}</span>}
              <span className="chip chip-lang">EN</span>
            </div>
          </header>
          <div className="reader-rule" aria-hidden="true"><span /></div>
          <div className="reader-body">
            {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
          </div>
        </article>
        <aside className="reader-aside">
          <section className="aside-card aside-card-accent">
            <p className="kicker">Fonte</p>
            <p className="aside-text">Documento de referência de <strong>{ref.org}</strong>.</p>
            {ref.source_url && (
              <a href={ref.source_url} target="_blank" rel="noreferrer" className="btn btn-sm aside-btn">
                Abrir fonte original <span aria-hidden="true">↗</span>
              </a>
            )}
            {ref.path && <p className="corpus-foot mono">{ref.path}</p>}
          </section>
        </aside>
      </div>
    </div>
  );
}
