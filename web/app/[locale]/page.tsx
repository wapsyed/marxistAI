import type { Metadata } from 'next';
import Link from 'next/link';
import SearchForm from '@/components/SearchForm';
import { HomeFigure } from '@/components/NatureFigures';
import { IconArrow } from '@/components/Icons';
import { getAuthorTotals, getCorpusStats, getFeaturedWorks } from '@/lib/queries';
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
  return {
    title: {
      absolute:
        locale === 'pt'
          ? 'MarxistAI — Arquivo Marx, Engels & Lenin'
          : 'MarxistAI — Marx, Engels & Lenin Archive',
    },
    description: dict.home.lede,
  };
}

export default async function HomePage({ params }: Props) {
  const locale = resolveLocale((await params).locale);
  const dict = getDict(locale);
  const fmt = (n: number | string | null | undefined) => formatNumberLocale(n, locale);

  const [stats, featured, authorTotals] = await Promise.all([
    getCorpusStats(),
    getFeaturedWorks(6),
    getAuthorTotals(),
  ]);
  const authorMap = new Map(authorTotals.map((a) => [a.author, a]));
  const mainAuthors = (['marx', 'engels', 'marx-engels', 'lenin'] as const).filter((a) =>
    authorMap.has(a),
  );

  return (
    <>
      <div className="wrap">
        <section className="hero">
          <h1 className="hero-title">
            Marx, Engels
            <br />
            <span className="amp">&amp;</span> <span className="accent">Lenin</span>
          </h1>
          <p className="hero-lede">{dict.home.lede}</p>
          <SearchForm locale={locale} />
          <div className="hero-links">
            <Link className="btn btn-primary" href={localeHref(locale, '/chat')}>
              {dict.home.ctaChat} <IconArrow />
            </Link>
            <Link className="btn" href={localeHref(locale, '/estatisticas')}>
              {dict.home.ctaStats}
            </Link>
            <Link className="btn" href={localeHref(locale, '/referencias')}>
              {dict.home.ctaReferences}
            </Link>
          </div>
        </section>

        <section className="kpi-band" aria-label="MarxistAI">
          <div className="kpi">
            <span className="kpi-num">{fmt(stats.documents)}</span>
            <span className="kpi-label">{dict.home.kpiDocuments}</span>
          </div>
          <div className="kpi">
            <span className="kpi-num">{compactNumber(stats.words, locale)}</span>
            <span className="kpi-label">{dict.home.kpiWords}</span>
          </div>
          <div className="kpi">
            <span className="kpi-num">{fmt(stats.chunks)}</span>
            <span className="kpi-label">{dict.home.kpiChunks}</span>
          </div>
          <div className="kpi">
            <span className="kpi-num">{stats.languages}</span>
            <span className="kpi-label">{dict.home.kpiLanguages}</span>
          </div>
        </section>

        <section className="section">
          <div className="section-head">
            <h2 className="section-title">{dict.home.figTitle}</h2>
            <Link className="text-link" href={localeHref(locale, '/estatisticas')}>
              {dict.home.figLink} <IconArrow />
            </Link>
          </div>
          <HomeFigure stats={stats} locale={locale} dict={dict} />
        </section>

        <section className="section">
          <div className="section-head">
            <h2 className="section-title">{dict.home.featuredTitle}</h2>
            <Link className="text-link" href={localeHref(locale, '/busca')}>
              {dict.home.featuredLink} <IconArrow />
            </Link>
          </div>
          {featured.length > 0 ? (
            <div className="feature-grid">
              {featured.map((w) => {
                const a = authorSlug(w.author);
                return (
                  <Link
                    href={localeHref(locale, `/obra/${w.id}`)}
                    className="feature-card"
                    key={w.id}
                  >
                    <div className="feature-card-top">
                      <span className="chip chip-lang">{w.lang.toUpperCase()}</span>
                      <span className="feature-author" style={{ color: AUTHOR_COLORS[a] }}>
                        {dict.authorsShort[a as keyof typeof dict.authorsShort]}
                      </span>
                    </div>
                    <h3 className="feature-title">{w.title}</h3>
                    <div className="feature-foot">
                      <span>{formatYear(w.year, dict.common.yearUnknown)}</span>
                      <span className="dot" aria-hidden="true">·</span>
                      <span>
                        {fmt(w.word_count)} {dict.common.wordsShort}
                      </span>
                      <IconArrow className="feature-arrow" />
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <p className="empty-note">—</p>
          )}
        </section>

        <section className="section">
          <div className="section-head">
            <h2 className="section-title">{dict.home.authorsTitle}</h2>
          </div>
          <div className="author-list">
            {mainAuthors.map((a) => {
              const info = authorMap.get(a)!;
              const color = AUTHOR_COLORS[a];
              return (
                <Link
                  key={a}
                  href={localeHref(locale, `/busca?autor=${a}`)}
                  className="author-row"
                >
                  <span className="author-dot" style={{ background: color }} aria-hidden="true" />
                  <div className="author-row-main">
                    <h3>{dict.authorsShort[a]}</h3>
                    <p>{dict.authorTags[a]}</p>
                  </div>
                  <span className="author-row-count">
                    {fmt(info.n)} <i>{dict.common.documents}</i>
                  </span>
                  <IconArrow className="author-row-arrow" />
                </Link>
              );
            })}
          </div>
        </section>
      </div>

      <section className="chat-band">
        <div className="wrap chat-band-inner">
          <div>
            <h2 className="chat-band-title">
              {dict.home.chatTitle}
              <br />
              <span className="chat-band-accent">{dict.home.chatAccent}</span>
            </h2>
            <p className="chat-band-text">{dict.home.chatText}</p>
            <div className="chat-band-actions">
              <Link className="btn btn-crimson" href={localeHref(locale, '/chat')}>
                {dict.home.chatCta} <IconArrow />
              </Link>
              <Link className="btn btn-outline-light" href={localeHref(locale, '/busca')}>
                {dict.home.chatSecondary}
              </Link>
            </div>
          </div>
          <div className="chat-demo" aria-hidden="true">
            <div className="chat-demo-q">{dict.home.demoQuestion}</div>
            <div className="chat-demo-a">
              <span className="chat-demo-label">{dict.home.demoLabel}</span>
              {dict.home.demoAnswer} <span className="chat-demo-cite">[1]</span>
              <span className="chat-demo-cite">[2]</span>
              <div className="chat-demo-src">
                <span>[1] {dict.home.demoSources[0]}</span>
                <span>[2] {dict.home.demoSources[1]}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="wrap">
        <section className="refs-teaser">
          <div>
            <h2 className="refs-title">{dict.home.refsTitle}</h2>
            <p>{dict.home.refsText}</p>
          </div>
          <div className="refs-side">
            <span className="stamp">{dict.home.refsStamp}</span>
            <Link className="btn" href={localeHref(locale, '/referencias')}>
              {dict.home.refsCta} <IconArrow />
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
