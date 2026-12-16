'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { getDict, localeHref, type Locale } from '@/lib/i18n';
import { assetPath } from '@/lib/paths';
import {
  DOC_BUCKET,
  type CatalogRow,
  type CorpusDoc,
} from '@/lib/corpus-types';
import { AUTHOR_COLORS, authorSlug, formatNumberLocale, formatYear, sourceLines } from '@/lib/format';
import { IconArrowLeft, IconExternal } from '@/components/Icons';

let catalogPromise: Promise<CatalogRow[]> | null = null;
function loadCatalog(): Promise<CatalogRow[]> {
  if (!catalogPromise) {
    catalogPromise = fetch(assetPath('/corpus/catalog.json'))
      .then((r) => (r.ok ? r.json() : []))
      .catch(() => []);
  }
  return catalogPromise;
}

const SOURCE_NAMES: Record<string, string> = {
  'marxists.org': 'Marxists Internet Archive',
  'localhost': 'Fonte local',
};

export default function ReaderClient({ locale }: { locale: Locale }) {
  const dict = getDict(locale);
  const params = useSearchParams();
  const rawId = params.get('id') || '';
  const id = /^\d+$/.test(rawId) ? Number(rawId) : 0;

  const [doc, setDoc] = useState<CorpusDoc | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'notfound'>(id ? 'loading' : 'notfound');
  const [related, setRelated] = useState<CatalogRow[]>([]);

  useEffect(() => {
    if (!id) {
      setStatus('notfound');
      return;
    }
    let cancelled = false;
    setStatus('loading');
    setDoc(null);
    setRelated([]);
    fetch(assetPath(`/corpus/docs/${Math.floor(id / DOC_BUCKET)}/${id}.json`))
      .then(async (r) => {
        if (!r.ok) throw new Error('not found');
        return (await r.json()) as CorpusDoc;
      })
      .then((d) => {
        if (cancelled) return;
        setDoc(d);
        setStatus('ready');
        document.title = `${d.title} · MarxistAI`;
        // Related works (same author, longest first) from the local catalogue.
        loadCatalog().then((rows) => {
          if (cancelled) return;
          const rel = rows
            .filter((row) => row[2] === d.author && row[0] !== d.id)
            .sort((a, b) => b[7] - a[7])
            .slice(0, 5);
          setRelated(rel);
        });
      })
      .catch(() => {
        if (!cancelled) setStatus('notfound');
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (status === 'loading') {
    return (
      <div className="wrap page-wrap">
        <p className="empty-note">{dict.common.loading}</p>
      </div>
    );
  }

  if (status === 'notfound' || !doc) {
    return (
      <div className="wrap page-wrap">
        <div className="empty-panel">
          <h2 className="section-title section-title-sm">{dict.reader.notFoundTitle}</h2>
          <p>{dict.reader.notFoundText}</p>
          <Link href={localeHref(locale, '/referencias')} className="btn">
            {dict.reader.back}
          </Link>
        </div>
      </div>
    );
  }

  const rawParagraphs = doc.body.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const paragraphs = rawParagraphs.filter(
    (p, i) => !(i === 0 && /^(MIA\s*>\s*)?Biblioteca\s*>/i.test(p)),
  );
  const a = authorSlug(doc.author);
  const author = dict.authors[a as keyof typeof dict.authors] ?? doc.author;
  const authorShort = dict.authorsShort[a as keyof typeof dict.authorsShort] ?? doc.author;
  const infoLines = sourceLines(doc.source_info);
  const readingMinutes = Math.max(1, Math.round(doc.word_count / 220));
  const fmt = (n: number | string | null | undefined) => formatNumberLocale(n, locale);
  const sourceName = SOURCE_NAMES[doc.source] ?? doc.source;

  return (
    <div className="wrap page-wrap">
      <nav className="reader-top" aria-label="Breadcrumb">
        <Link href={localeHref(locale, '/referencias')} className="text-link backlink">
          <IconArrowLeft size={13} /> {dict.reader.back}
        </Link>
        <span className="crumb-sep" aria-hidden="true">/</span>
        <Link href={localeHref(locale, `/referencias?autor=${a}`)} className="text-link">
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
              <Link href={localeHref(locale, `/referencias?autor=${a}`)} className="btn btn-sm">
                {dict.reader.moreBy(authorShort)}
              </Link>
              <Link href={localeHref(locale, '/skill')} className="btn btn-sm">
                {dict.nav.skill}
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
              <div><dt>{dict.reader.fields.source}</dt><dd>{sourceName}</dd></div>
              <div><dt>{dict.reader.fields.length}</dt><dd>{fmt(doc.word_count)} {dict.common.words}</dd></div>
              <div><dt>{dict.reader.fields.id}</dt><dd className="mono">#{doc.id}</dd></div>
            </dl>
          </section>

          {related.length > 0 && (
            <section className="aside-card">
              <h2 className="aside-title">{dict.reader.alsoBy(authorShort)}</h2>
              <ul className="related-list">
                {related.map((r) => (
                  <li key={r[0]}>
                    <Link href={localeHref(locale, `/obra/?id=${r[0]}`)}>
                      <span className="related-title">{r[1]}</span>
                      <span className="related-meta">
                        {formatYear(r[6], dict.common.yearUnknown)} · {r[3].toUpperCase()} · {fmt(r[7])} {dict.common.wordsShort}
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
