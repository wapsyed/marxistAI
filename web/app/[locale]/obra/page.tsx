import { Suspense } from 'react';
import type { Metadata } from 'next';
import ReaderClient from '@/components/ReaderClient';
import { getDict, resolveLocale } from '@/lib/i18n';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  const dict = getDict(locale);
  return { title: dict.reader.back, description: dict.home.lede };
}

export default async function WorkPage({ params }: Props) {
  const locale = resolveLocale((await params).locale);
  const dict = getDict(locale);
  return (
    <Suspense
      fallback={
        <div className="wrap page-wrap">
          <p className="empty-note">{dict.common.loading}</p>
        </div>
      }
    >
      <ReaderClient locale={locale} />
    </Suspense>
  );
}
