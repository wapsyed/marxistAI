import type { Metadata } from 'next';
import ExamplesGallery from '@/components/ExamplesGallery';
import { getDict, resolveLocale } from '@/lib/i18n';

export const dynamicParams = false;

export function generateStaticParams() {
  return [{ locale: 'en' }];
}

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  const t = getDict(locale).examples;
  return {
    title: t.titleAttr,
    description: t.lede,
    alternates: {
      canonical: '/en/examples',
      languages: { 'pt-BR': '/pt/exemplos', en: '/en/examples' },
    },
  };
}

export default async function ExamplesEnPage({ params }: Props) {
  const locale = resolveLocale((await params).locale);
  return <ExamplesGallery locale={locale} />;
}
