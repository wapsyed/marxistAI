import type { Metadata } from 'next';
import Link from 'next/link';
import SearchForm from '@/components/SearchForm';
import { HomeSocialPreview } from '@/components/SocialFigures';
import { IconArrow } from '@/components/Icons';
import { getAuthorTotals, getCorpusStats, getFeaturedWorks } from '@/lib/queries';
import { getDict, localeHref, resolveLocale } from '@/lib/i18n';
import { assetPath } from '@/lib/paths';

import {
  AUTHOR_COLORS,
  authorSlug,
  compactNumber,
  formatNumberLocale,
  formatYear,
} from '@/lib/format';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  const dict = getDict(locale);
  const siteTitle =
    locale === 'pt'
      ? 'MarxistAI — IA para a classe trabalhadora'
      : 'MarxistAI — AI for the Working Class';
  return {
    title: { absolute: siteTitle },
    description: dict.home.lede,
    openGraph: {
      title: siteTitle,
      description: dict.home.lede,
      siteName: 'MarxistAI',
      locale: locale === 'pt' ? 'pt_BR' : 'en_US',
      type: 'website',
    },
    twitter: {
      card: 'summary',
      title: siteTitle,
      description: dict.home.lede,
    },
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
  const figureHref = assetPath(
    locale === 'en' ? '/figures/kit-para-militar-en.jpg' : '/figures/kit-para-militar.jpg',
  );

  return (
    <>
      <div className="wrap">
        <section className="hero">
          <h1 className="hero-title hero-title-ai">
            MarxistAI,
            <br />
            <span className="accent">{dict.home.heroAccent}</span>
          </h1>
          <SearchForm locale={locale} />
          <div className="hero-links">
            <Link
              className="btn btn-primary"
              href={localeHref(locale, locale === 'pt' ? '/exemplos' : '/examples')}
            >
              {dict.nav.examples} <IconArrow />
            </Link>
            <Link className="btn" href={localeHref(locale, '/skill')}>
              {dict.nav.skill}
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
            <span className="kpi-num">{stats.authors}</span>
            <span className="kpi-label">{dict.home.kpiAuthors}</span>
          </div>
          <div className="kpi">
            <span className="kpi-num">{stats.languages}</span>
            <span className="kpi-label">{dict.home.kpiLanguages}</span>
          </div>
        </section>

        <section className="section home-about" aria-labelledby="about-title">
          <div className="home-about-grid">
            <div className="home-about-main">
              <h2 className="section-title section-title-sm" id="about-title">
                {dict.home.aboutTitle}
              </h2>
              {dict.home.aboutParagraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <dl className="home-credits">
              <div>
                <dt>{dict.home.aboutCreditLabel}</dt>
                <dd>{dict.home.aboutCreditName}</dd>
              </div>
              <div>
                <dt>{dict.home.aboutCollabLabel}</dt>
                <dd>{dict.home.aboutCollabText}</dd>
              </div>
              <div>
                <dt>{dict.home.aboutGoalLabel}</dt>
                <dd>{dict.home.aboutGoalText}</dd>
              </div>
            </dl>
          </div>
          <figure className="home-figure">
            <a href={figureHref} target="_blank" rel="noreferrer" aria-label={dict.home.figureAlt}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={figureHref}
                alt={dict.home.figureAlt}
                width={2000}
                height={1125}
                loading="lazy"
              />
            </a>
            <figcaption>{dict.home.figureCaption}</figcaption>
          </figure>
        </section>

        <section className="section">
          <div className="section-head">
            <h2 className="section-title">{dict.home.figTitle}</h2>
            <Link className="text-link" href={localeHref(locale, '/estatisticas')}>
              {dict.home.figLink} <IconArrow />
            </Link>
          </div>
          <HomeSocialPreview locale={locale} />
        </section>

        <section className="section">
          <div className="section-head">
            <h2 className="section-title">{dict.home.featuredTitle}</h2>
            <Link className="text-link" href={localeHref(locale, '/referencias')}>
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
                  href={localeHref(locale, `/referencias?autor=${a}`)}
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

      <section className="skill-band">
        <div className="wrap skill-band-inner">
          <div>
            <h2 className="skill-band-title">
              {dict.home.skillTitle}
              <br />
              <span className="skill-band-accent">{dict.home.skillAccent}</span>
            </h2>
            <p className="skill-band-text">{dict.home.skillText}</p>
            <div className="skill-band-actions">
              <Link className="btn btn-crimson" href={localeHref(locale, '/skill')}>
                {dict.home.skillCta} <IconArrow />
              </Link>
              <Link className="btn btn-outline-light" href={localeHref(locale, '/skill#install-prompt')}>
                {dict.home.skillSecondary}
              </Link>
            </div>
          </div>
          <div className="skill-install">
            <span className="skill-install-label">{dict.skill.installTitle}</span>
            <code className="skill-install-cmd">{dict.home.skillCommand}</code>
            <pre className="skill-install-tree">{dict.skill.tree}</pre>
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
