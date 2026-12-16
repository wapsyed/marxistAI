import { Suspense } from 'react';
import type { Metadata } from 'next';
import CatalogExplorer from '@/components/CatalogExplorer';
import { ReadingSection } from '@/components/SocialFigures';
import { getDict, resolveLocale } from '@/lib/i18n';
import { getFacets, loadCorpusStats } from '@/lib/queries';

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
  const facets = { ...getFacets(), total: loadCorpusStats().totals.documents };

  return (
    <div className="wrap page-wrap">
      <header className="page-head">
        <h1 className="page-title">{r.title}</h1>
        <p className="page-lede">{r.lede}</p>
      </header>

      <Suspense fallback={<p className="empty-note">{r.loadingCatalog}</p>}>
        <CatalogExplorer locale={locale} facets={facets} />
      </Suspense>

      <ReadingSection locale={locale} />
    </div>
  );
}
