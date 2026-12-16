import type { Metadata } from 'next';
import Link from 'next/link';
import { getReferences } from '@/lib/queries';
import { getDict, localeHref, resolveLocale } from '@/lib/i18n';
import { IconArrow } from '@/components/Icons';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  const dict = getDict(locale);
  return { title: dict.references.titleAttr, description: dict.references.lede };
}

export default async function ReferencesPage({ params }: Props) {
  const locale = resolveLocale((await params).locale);
  const dict = getDict(locale);
  const r = dict.references;
  const refs = await getReferences();
  const groups = new Map<string, typeof refs>();
  for (const item of refs) {
    if (!groups.has(item.org)) groups.set(item.org, []);
    groups.get(item.org)!.push(item);
  }

  return (
    <div className="wrap page-wrap">
      <header className="page-head">
        <h1 className="page-title">{r.title}</h1>
        <p className="page-lede">{r.lede}</p>
      </header>

      {refs.length === 0 ? (
        <section className="refs-empty">
          <div>
            <p className="stamp">{r.emptyKicker}</p>
            <h2 className="section-title section-title-sm">{r.emptyTitle}</h2>
            <p className="refs-empty-text">{r.emptyText}</p>
            <div className="hero-links">
              <Link href={localeHref(locale, '/busca')} className="btn">
                {r.ctaCorpus}
              </Link>
              <Link href={localeHref(locale, '/skill')} className="btn btn-primary">
                {r.ctaSkill} <IconArrow />
              </Link>
            </div>
          </div>
          <span className="refs-empty-side">{r.emptyAside}</span>
        </section>
      ) : (
        <div className="refs-groups">
          {[...groups.entries()].map(([org, items]) => (
            <section key={org} className="refs-group">
              <div className="section-head">
                <h2 className="section-title section-title-sm">{org}</h2>
                <span className="results-page">{r.count(items.length)}</span>
              </div>
              <div className="feature-grid">
                {items.map((item) => (
                  <Link
                    key={item.slug}
                    href={localeHref(locale, `/referencias/${item.slug}`)}
                    className="feature-card"
                  >
                    <div className="feature-card-top">
                      <span className="chip chip-lang">EN</span>
                      <span className="feature-author">{org}</span>
                    </div>
                    <h3 className="feature-title">{item.title}</h3>
                    <div className="feature-foot">
                      <span>{item.published || dict.common.yearUnknown}</span>
                      <IconArrow className="feature-arrow" />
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
