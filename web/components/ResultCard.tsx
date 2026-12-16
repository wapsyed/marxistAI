import Link from 'next/link';
import type { SearchRow } from '@/lib/queries';
import {
  authorName,
  authorSlug,
  collectionName,
  formatNumber,
  formatYear,
} from '@/lib/format';

function Snippet({ text }: { text: string }) {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  const parts = clean.split(/«([^»]+)»/g);
  return (
    <p className="result-snippet">
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <mark key={i}>{part}</mark>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </p>
  );
}

export default function ResultCard({ row, index }: { row: SearchRow; index: number }) {
  const a = authorSlug(row.author);
  return (
    <article className="result-card">
      <div className="result-index" aria-hidden="true">
        {String(index).padStart(2, '0')}
      </div>
      <div className="result-body">
        <div className="meta-row">
          <span className={`chip chip-author author-${a}`}>{authorName(row.author)}</span>
          <span className="chip chip-lang">{row.lang.toUpperCase()}</span>
          <span className="chip chip-plain">{formatYear(row.year)}</span>
          <span className="chip chip-ghost">{collectionName(row.collection)}</span>
        </div>
        <h2 className="result-title">
          <Link href={`/obra/${row.id}`}>{row.title}</Link>
        </h2>
        {row.heading && row.heading !== row.title && (
          <p className="result-heading">{row.heading}</p>
        )}
        <Snippet text={row.snippet} />
        <div className="result-footer">
          <span className="result-meta">{formatNumber(row.word_count)} palavras</span>
          <span className="result-sep" aria-hidden="true">·</span>
          <a className="text-link" href={row.url} target="_blank" rel="noreferrer">
            Fonte original ↗
          </a>
          <Link className="result-read" href={`/obra/${row.id}`}>
            Ler obra <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
