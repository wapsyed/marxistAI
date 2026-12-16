import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import ExamplesGallery from '@/components/ExamplesGallery';
import { getDict, resolveLocale } from '@/lib/i18n';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  const t = getDict(locale).examples;
  return {
    title: t.titleAttr,
    description: t.lede,
    alternates: {
      canonical: '/pt/exemplos',
      languages: { 'pt-BR': '/pt/exemplos', en: '/en/examples' },
    },
  };
}

export default async function ExamplesPtPage({ params }: Props) {
  const locale = resolveLocale((await params).locale);
  if (locale === 'en') redirect('/en/examples');
  return <ExamplesGallery locale={locale} />;
}
