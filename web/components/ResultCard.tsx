import Link from 'next/link';
import type { SearchRow } from '@/lib/queries';
import { getDict, localeHref, type Locale } from '@/lib/i18n';
import { authorSlug, formatYear } from '@/lib/format';
import { IconArrow, IconExternal } from '@/components/Icons';

function Snippet({ text }: { text: string }) {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  const parts = clean.split(/«([^»]+)»/g);
  return (
    <p className="result-snippet">
      {parts.map((part, i) =>
        i % 2 === 1 ? <mark key={i}>{part}</mark> : <span key={i}>{part}</span>,
      )}
    </p>
  );
}

export default function ResultCard({
  row,
  index,
  locale,
}: {
  row: SearchRow;
  index: number;
  locale: Locale;
}) {
  const dict = getDict(locale);
  const a = authorSlug(row.author);
  const href = localeHref(locale, `/obra/${row.id}`);
  return (
    <article className="result-card">
      <div className="meta-row">
        <span className={`chip author-${a}`}>{dict.authors[row.author as keyof typeof dict.authors] ?? row.author}</span>
        <span className="chip chip-lang">{row.lang.toUpperCase()}</span>
        <span className="chip chip-plain">{formatYear(row.year, dict.common.yearUnknown)}</span>
        <span className="chip chip-ghost">{dict.collections[row.collection as keyof typeof dict.collections] ?? row.collection}</span>
      </div>
      <h2 className="result-title">
        <Link href={href}>{row.title}</Link>
      </h2>
      <Snippet text={row.snippet} />
      <div className="result-footer">
        <span className="result-meta">
          {index}. {Number(row.word_count).toLocaleString(locale === 'pt' ? 'pt-BR' : 'en-US')} {dict.common.words}
        </span>
        <a className="result-source" href={row.url} target="_blank" rel="noreferrer">
          {dict.common.originalSource} <IconExternal size={12} />
        </a>
        <Link className="result-read" href={href}>
          {dict.search.readWork} <IconArrow size={13} />
        </Link>
      </div>
    </article>
  );
}
