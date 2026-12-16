import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDocument, getRelatedWorks } from '@/lib/queries';
import { getDict, localeHref, resolveLocale, type Locale } from '@/lib/i18n';
import { AUTHOR_COLORS, authorSlug, formatNumberLocale, formatYear, sourceLines } from '@/lib/format';
import { IconArrow, IconArrowLeft, IconExternal } from '@/components/Icons';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ locale: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale, id } = await params;
  const locale = resolveLocale(rawLocale);
  const dict = getDict(locale);
  const doc = await getDocument(Number(id));
  if (!doc) return { title: dict.reader.notFoundTitle };
  const a = authorSlug(doc.author);
  return {
    title: doc.title,
    description: `${dict.authors[a as keyof typeof dict.authors]} — ${doc.title}.`,
  };
}

export default async function WorkPage({ params }: Props) {
  const { locale: rawLocale, id } = await params;
  const locale: Locale = resolveLocale(rawLocale);
  const dict = getDict(locale);
  const doc = await getDocument(Number(id));
  if (!doc) notFound();

  const related = await getRelatedWorks(doc.author, doc.id, 5);
  const rawParagraphs = doc.body.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const paragraphs = rawParagraphs.filter(
    (p, i) => !(i === 0 && /^(MIA\s*>\s*)?Biblioteca\s*>/i.test(p)),
  );
  const a = authorSlug(doc.author);
  const author = dict.authors[a as keyof typeof dict.authors];
  const authorShort = dict.authorsShort[a as keyof typeof dict.authorsShort];
  const infoLines = sourceLines(doc.source_info);
  const readingMinutes = Math.max(1, Math.round(doc.word_count / 220));
  const fmt = (n: number | string | null | undefined) => formatNumberLocale(n, locale);

  return (
    <div className="wrap page-wrap">
      <nav className="reader-top" aria-label="Breadcrumb">
        <Link href={localeHref(locale, '/busca')} className="text-link backlink">
          <IconArrowLeft size={13} /> {dict.reader.back}
        </Link>
        <span className="crumb-sep" aria-hidden="true">/</span>
        <Link href={localeHref(locale, `/busca?autor=${a}`)} className="text-link">
          {authorShort}
        </Link>
        <span className="crumb-sep" aria-hidden="true">/</span>
        <span className="reader-crumb">{dict.collections[doc.collection as keyof typeof dict.collections] ?? doc.collection}</span>
      </nav>

      <div className="reader-grid">
        <article className="reader-article">
          <header className="reader-header">
            <h1 className="reader-title">{doc.title}</h1>
            {doc.heading && doc.heading !== doc.title && (
              <p className="reader-subtitle">{doc.heading}</p>
            )}
            <div className="meta-row">
              <span className={`chip author-${a}`}>{author}</span>
              <span className="chip chip-plain">{formatYear(doc.year, dict.common.yearUnknown)}</span>
              <span className="chip chip-lang">{doc.lang.toUpperCase()}</span>
            </div>
            <p className="reader-stats-line">
              {dict.reader.words(fmt(doc.word_count))} · {dict.reader.readingTime(readingMinutes)} ·{' '}
              {dict.reader.paragraphs(paragraphs.length)}
            </p>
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
            <p>
              {dict.reader.end} · {doc.title}
            </p>
            <div className="reader-end-actions">
              <Link href={localeHref(locale, `/busca?autor=${a}`)} className="btn btn-sm">
                {dict.reader.moreBy(authorShort)}
              </Link>
              <Link href={localeHref(locale, '/chat')} className="btn btn-sm btn-primary">
                {dict.reader.askChat} <IconArrow size={13} />
              </Link>
            </div>
          </footer>
        </article>

        <aside className="reader-aside">
          <section className="aside-card">
            <h2 className="aside-title">{dict.reader.credits}</h2>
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
              <p className="aside-text">{dict.reader.creditsFallback}</p>
            )}
            <a href={doc.url} target="_blank" rel="noreferrer" className="btn btn-sm aside-btn">
              {dict.common.openOriginal} <IconExternal />
            </a>
          </section>

          <section className="aside-card">
            <h2 className="aside-title">{dict.reader.sheet}</h2>
            <dl className="aside-dl">
              <div><dt>{dict.reader.fields.author}</dt><dd>{authorShort}</dd></div>
              <div><dt>{dict.reader.fields.language}</dt><dd>{dict.langs[doc.lang as keyof typeof dict.langs] ?? doc.lang.toUpperCase()}</dd></div>
              <div><dt>{dict.reader.fields.year}</dt><dd>{formatYear(doc.year, dict.common.yearUnknown)}</dd></div>
              <div><dt>{dict.reader.fields.collection}</dt><dd>{dict.collections[doc.collection as keyof typeof dict.collections] ?? doc.collection}</dd></div>
              <div><dt>{dict.reader.fields.length}</dt><dd>{fmt(doc.word_count)} {dict.common.words}</dd></div>
              <div><dt>{dict.reader.fields.id}</dt><dd className="mono">#{doc.id}</dd></div>
            </dl>
          </section>

          {related.length > 0 && (
            <section className="aside-card">
              <h2 className="aside-title">{dict.reader.alsoBy(authorShort)}</h2>
              <ul className="related-list">
                {related.map((r) => (
                  <li key={r.id}>
                    <Link href={localeHref(locale, `/obra/${r.id}`)}>
                      <span className="related-title">{r.title}</span>
                      <span className="related-meta">
                        {formatYear(r.year, dict.common.yearUnknown)} · {r.lang.toUpperCase()} · {fmt(r.word_count)} {dict.common.wordsShort}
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
