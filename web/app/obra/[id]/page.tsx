import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDocument, getRelatedWorks } from '@/lib/queries';
import {
  AUTHOR_COLORS,
  authorName,
  authorSlug,
  authorShort,
  collectionName,
  formatNumber,
  formatYear,
  LANG_NAMES,
  sourceLines,
} from '@/lib/format';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const doc = await getDocument(Number(id));
  if (!doc) return { title: 'Obra não encontrada' };
  return {
    title: doc.title,
    description: `${authorName(doc.author)} — ${doc.title}. ${formatNumber(doc.word_count)} palavras no MarxistAI.`,
  };
}

export default async function WorkPage({ params }: Props) {
  const { id } = await params;
  const numId = Number(id);
  const doc = await getDocument(numId);
  if (!doc) notFound();

  const related = await getRelatedWorks(doc.author, doc.id, 5);
  const rawParagraphs = doc.body.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  // Newer Portuguese MIA templates repeat the site breadcrumb as the first
  // paragraph inside <main>; hide that navigation line from the reader.
  const paragraphs = rawParagraphs.filter(
    (p, i) => !(i === 0 && /^MIA\s*>\s*Biblioteca/i.test(p)),
  );
  const a = authorSlug(doc.author);
  const infoLines = sourceLines(doc.source_info);
  const readingMinutes = Math.max(1, Math.round(doc.word_count / 220));

  return (
    <div className="wrap page-wrap">
      <nav className="reader-top" aria-label="Trilha de navegação">
        <Link href="/busca" className="text-link">← Busca</Link>
        <span className="crumb-sep" aria-hidden="true">/</span>
        <Link href={`/busca?autor=${a}`} className="text-link">{authorShort(doc.author)}</Link>
        <span className="crumb-sep" aria-hidden="true">/</span>
        <span className="reader-crumb">{collectionName(doc.collection)}</span>
      </nav>

      <div className="reader-grid">
        <article className="reader-article">
          <header className="reader-header">
            <p className="kicker" style={{ color: AUTHOR_COLORS[a] }}>
              {authorName(doc.author)} · {LANG_NAMES[doc.lang] ?? doc.lang.toUpperCase()}
            </p>
            <h1 className="reader-title">{doc.title}</h1>
            {doc.heading && doc.heading !== doc.title && (
              <p className="reader-subtitle">{doc.heading}</p>
            )}
            <div className="meta-row">
              <span className={`chip chip-author author-${a}`}>{authorName(doc.author)}</span>
              <span className="chip chip-plain">{formatYear(doc.year)}</span>
              <span className="chip chip-lang">{doc.lang.toUpperCase()}</span>
              <span className="chip chip-ghost">{collectionName(doc.collection)}</span>
            </div>
            <div className="reader-stats-line">
              <span>{formatNumber(doc.word_count)} palavras</span>
              <span className="dot" aria-hidden="true">·</span>
              <span>~{readingMinutes} min de leitura</span>
              <span className="dot" aria-hidden="true">·</span>
              <span>{paragraphs.length} parágrafos</span>
            </div>
          </header>

          <div className="reader-rule" aria-hidden="true">
            <span style={{ background: AUTHOR_COLORS[a] }} />
          </div>

          <div className="reader-body">
            {paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>

          <footer className="reader-end">
            <span className="reader-end-mark" aria-hidden="true" />
            <p>Fim do documento · {doc.title}</p>
            <div className="reader-end-actions">
              <Link href={`/busca?autor=${a}`} className="btn btn-sm">
                Mais obras de {authorShort(doc.author)}
              </Link>
              <Link href="/chat" className="btn btn-sm btn-primary">
                Perguntar ao Chat RAG
              </Link>
            </div>
          </footer>
        </article>

        <aside className="reader-aside">
          <section className="aside-card aside-card-accent">
            <p className="kicker">Fonte &amp; créditos</p>
            {infoLines.length > 0 ? (
              <div className="source-lines">
                {infoLines.map((line, i) => (
                  <div className="source-line" key={i}>
                    {line.label && <span className="source-label">{line.label}</span>}
                    {line.value && <p>{line.value}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <p className="aside-text">
                Documento transcrito no Marxists Internet Archive, seção{' '}
                <strong>{collectionName(doc.collection)}</strong>. Consulte a página original
                para créditos completos de transcrição e tradução.
              </p>
            )}
            <a href={doc.url} target="_blank" rel="noreferrer" className="btn btn-sm aside-btn">
              Abrir fonte original <span aria-hidden="true">↗</span>
            </a>
          </section>

          <section className="aside-card">
            <p className="kicker">Ficha técnica</p>
            <dl className="aside-dl">
              <div><dt>Autor</dt><dd>{authorName(doc.author)}</dd></div>
              <div><dt>Idioma</dt><dd>{LANG_NAMES[doc.lang] ?? doc.lang}</dd></div>
              <div><dt>Ano</dt><dd>{formatYear(doc.year)}</dd></div>
              <div><dt>Coleção</dt><dd>{collectionName(doc.collection)}</dd></div>
              <div><dt>Extensão</dt><dd>{formatNumber(doc.word_count)} palavras</dd></div>
              <div><dt>ID no arquivo</dt><dd className="mono">#{doc.id}</dd></div>
            </dl>
          </section>

          {related.length > 0 && (
            <section className="aside-card">
              <p className="kicker">Também de {authorShort(doc.author)}</p>
              <ul className="related-list">
                {related.map((r) => (
                  <li key={r.id}>
                    <Link href={`/obra/${r.id}`}>
                      <span className="related-title">{r.title}</span>
                      <span className="related-meta">
                        {formatYear(r.year)} · {r.lang.toUpperCase()} · {formatNumber(r.word_count)} palavras
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
