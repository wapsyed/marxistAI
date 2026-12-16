import type { Metadata } from 'next';
import ChatClient from '@/components/ChatClient';
import { getCorpusStats } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Chat RAG',
  description: 'Converse com o corpus: respostas baseadas nas obras, com citações clicáveis.',
};

export default async function ChatPage() {
  const stats = await getCorpusStats();
  return (
    <ChatClient
      documentCount={stats.documents}
      chunkCount={stats.chunks}
      embeddedCount={stats.embedded}
    />
  );
}
