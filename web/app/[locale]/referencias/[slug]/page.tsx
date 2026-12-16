import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getReference } from '@/lib/queries';
import { getDict, localeHref, resolveLocale } from '@/lib/i18n';
import { IconArrowLeft, IconExternal } from '@/components/Icons';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  const locale = resolveLocale(rawLocale);
  const ref = await getReference(slug);
  return { title: ref ? ref.title : getDict(locale).references.titleAttr };
}

export default async function ReferencePage({ params }: Props) {
  const { locale: rawLocale, slug } = await params;
  const locale = resolveLocale(rawLocale);
  const dict = getDict(locale);
  const r = dict.references;
  const ref = await getReference(slug);
  if (!ref) notFound();
  const paragraphs = ref.body.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);

  return (
    <div className="wrap page-wrap">
      <nav className="reader-top" aria-label="Breadcrumb">
        <Link href={localeHref(locale, '/referencias')} className="text-link backlink">
          <IconArrowLeft size={13} /> {r.back}
        </Link>
        <span className="crumb-sep" aria-hidden="true">/</span>
        <span className="reader-crumb">{ref.org}</span>
      </nav>

      <div className="reader-grid">
        <article className="reader-article">
          <header className="reader-header">
            <h1 className="reader-title">{ref.title}</h1>
            <div className="meta-row">
              <span className="chip author-lenin">{ref.org}</span>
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
          <section className="aside-card">
            <h2 className="aside-title">{r.source}</h2>
            <p className="aside-text">{r.sourceText(ref.org)}</p>
            {ref.source_url && (
              <a href={ref.source_url} target="_blank" rel="noreferrer" className="btn btn-sm aside-btn">
                {dict.common.openOriginal} <IconExternal />
              </a>
            )}
            {ref.path && <p className="aside-path mono">{ref.path}</p>}
          </section>
        </aside>
      </div>
    </div>
  );
}
