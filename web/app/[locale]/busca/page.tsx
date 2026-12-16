import type { Metadata } from 'next';
import LegacySearchRedirect from '@/components/LegacySearchRedirect';
import { getDict, resolveLocale } from '@/lib/i18n';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  return { title: getDict(locale).references.titleAttr };
}

export default async function LegacyBuscaPage({ params }: Props) {
  const locale = resolveLocale((await params).locale);
  return <LegacySearchRedirect locale={locale} />;
}
