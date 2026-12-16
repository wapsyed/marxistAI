import type { Metadata } from 'next';
import Link from 'next/link';
import {
  AuthorsFigure,
  BubbleFigure,
  DecadesFigure,
  HistogramFigure,
  LanguageTimelineFigure,
} from '@/components/NatureFigures';
import { IconArrow } from '@/components/Icons';
import { getCorpusStats, getDecadeLang, getTopWorks } from '@/lib/queries';
import { getBubbleStats, getHistogramData } from '@/lib/charts-data';
import { getDict, localeHref, resolveLocale } from '@/lib/i18n';
import {
  AUTHOR_COLORS,
  authorSlug,
  compactNumber,
  formatNumberLocale,
  formatYear,
} from '@/lib/format';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  const dict = getDict(locale);
  return { title: dict.stats.titleAttr, description: dict.stats.lede };
}

export default async function StatsPage({ params }: Props) {
  const locale = resolveLocale((await params).locale);
  const dict = getDict(locale);
  const s = dict.stats;
  const fmt = (n: number | string | null | undefined) => formatNumberLocale(n, locale);

  const [stats, histogram, bubbles, decadeLang, topWorks] = await Promise.all([
    getCorpusStats(),
    getHistogramData(),
    getBubbleStats(),
    getDecadeLang(),
    getTopWorks(10),
  ]);

  return (
    <div className="wrap page-wrap">
      <header className="page-head">
        <h1 className="page-title">{s.title}</h1>
        <p className="page-lede">{s.lede}</p>
      </header>

      <section className="kpi-band kpi-band-stats" aria-label={s.titleAttr}>
        <div className="kpi">
          <span className="kpi-num">{fmt(stats.documents)}</span>
          <span className="kpi-label">{s.kpi.documents}</span>
        </div>
        <div className="kpi">
          <span className="kpi-num">{compactNumber(stats.words, locale)}</span>
          <span className="kpi-label">{s.kpi.words}</span>
        </div>
        <div className="kpi">
          <span className="kpi-num">{compactNumber(stats.chunks, locale)}</span>
          <span className="kpi-label">{s.kpi.chunks}</span>
        </div>
        <div className="kpi">
          <span className="kpi-num">{stats.authors}</span>
          <span className="kpi-label">{s.kpi.authors}</span>
        </div>
        <div className="kpi">
          <span className="kpi-num">{stats.languages}</span>
          <span className="kpi-label">{s.kpi.languages}</span>
        </div>
        <div className="kpi">
          <span className="kpi-num kpi-num-range">
            {stats.yearMin ?? '—'}–{stats.yearMax ?? '—'}
          </span>
          <span className="kpi-label">{s.kpi.period}</span>
        </div>
      </section>

      <div className="figures">
        <DecadesFigure stats={stats} locale={locale} dict={dict} />
        <AuthorsFigure stats={stats} locale={locale} dict={dict} />
        <LanguageTimelineFigure stats={stats} data={decadeLang} locale={locale} dict={dict} />
        <BubbleFigure data={bubbles} locale={locale} dict={dict} />
        <HistogramFigure data={histogram} locale={locale} dict={dict} />
      </div>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title section-title-sm">{s.tableTitle}</h2>
          <Link className="text-link" href={localeHref(locale, '/busca')}>
            {s.tableLink} <IconArrow />
          </Link>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                {s.tableHeaders.map((h, i) => (
                  <th key={h} className={i === 5 ? 'num' : undefined}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {topWorks.map((w, i) => {
                const a = authorSlug(w.author);
                return (
                  <tr key={w.id}>
                    <td className="mono muted">{String(i + 1).padStart(2, '0')}</td>
                    <td>
                      <Link href={localeHref(locale, `/obra/${w.id}`)} className="table-title">
                        {w.title}
                      </Link>
                    </td>
                    <td className="table-author">
                      <span className="author-dot" style={{ background: AUTHOR_COLORS[a] }} aria-hidden="true" />
                      {dict.authorsShort[a]}
                    </td>
                    <td>
                      <span className="chip chip-lang chip-small">{w.lang.toUpperCase()}</span>
                    </td>
                    <td>{formatYear(w.year, dict.common.yearUnknown)}</td>
                    <td className="num mono">{fmt(w.word_count)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="nnote table-note">{s.note}</p>
      </section>
    </div>
  );
}
