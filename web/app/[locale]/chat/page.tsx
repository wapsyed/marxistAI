import type { Metadata } from 'next';
import ChatClient from '@/components/ChatClient';
import { getCorpusStats } from '@/lib/queries';
import { getDict, resolveLocale } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  const dict = getDict(locale);
  return { title: dict.chat.titleAttr, description: dict.chat.lede };
}

export default async function ChatPage({ params }: Props) {
  const locale = resolveLocale((await params).locale);
  const stats = await getCorpusStats();
  return (
    <ChatClient
      locale={locale}
      documentCount={stats.documents}
      chunkCount={stats.chunks}
      embeddedCount={stats.embedded}
    />
  );
}
