import { dbQuery } from './db';
import { embedQuery, GatewayError } from './gateway';
import { buildFtsInput } from './search';

export type RetrievedChunk = {
  chunk_id: number;
  document_id: number;
  seq: number;
  text: string;
  title: string;
  author: string;
  lang: string;
  year: number | null;
  url: string;
  score: number;
  method: 'semantic' | 'lexical';
};

export type Citation = {
  n: number;
  id: number;
  title: string;
  author: string;
  lang: string;
  year: number | null;
  url: string;
  pageUrl: string;
  score: number;
};

export async function retrieveContext(query: string, limit = 7): Promise<{
  chunks: RetrievedChunk[];
  method: 'semantic' | 'lexical';
  semanticError?: string;
}> {
  let semanticError: string | undefined;
  try {
    const vector = await embedQuery(query);
    const vecLiteral = `[${vector.join(',')}]`;
    const rows = await dbQuery<RetrievedChunk>(`
      SELECT c.id AS chunk_id, c.document_id, c.seq, c.text,
             d.title, d.author, d.lang, d.year, d.url,
             (1 - (c.embedding <=> $1::vector))::float8 AS score
      FROM chunks c
      JOIN documents d ON d.id = c.document_id
      WHERE c.embedding IS NOT NULL
      ORDER BY c.embedding <=> $1::vector
      LIMIT $2
    `, [vecLiteral, limit]);
    if (rows.length) {
      return { chunks: rows.map((r) => ({ ...r, method: 'semantic' as const })), method: 'semantic' };
    }
    semanticError = 'Nenhum chunk com embedding indexado';
  } catch (err) {
    if (err instanceof GatewayError) {
      semanticError = err.message;
      console.warn('[rag] semantic retrieval unavailable:', err.status, err.message.slice(0, 160));
    } else {
      semanticError = err instanceof Error ? err.message : String(err);
      console.warn('[rag] semantic retrieval failed:', semanticError);
    }
  }

  // Fallback: lexical retrieval through the Postgres full-text index.
  const rows = await dbQuery<RetrievedChunk>(`
    WITH q AS (SELECT websearch_to_tsquery('simple', public.immutable_unaccent($1)) AS query),
    ranked AS (
      SELECT d.id AS document_id, ts_rank(d.fts, q.query)::float8 AS rank, q.query
      FROM documents d, q
      WHERE d.fts @@ q.query
      ORDER BY rank DESC
      LIMIT 12
    )
    SELECT c.id AS chunk_id, c.document_id, c.seq, c.text,
           d.title, d.author, d.lang, d.year, d.url,
           r.rank AS score
    FROM ranked r
    JOIN documents d ON d.id = r.document_id
    JOIN LATERAL (
      SELECT id, document_id, seq, text FROM chunks
      WHERE document_id = r.document_id
      ORDER BY seq ASC
      LIMIT 2
    ) c ON true
    ORDER BY r.rank DESC, c.seq ASC
    LIMIT $2
  `, [buildFtsInput(query) || query, limit]);
  return {
    chunks: rows.map((r) => ({ ...r, method: 'lexical' as const })),
    method: 'lexical',
    semanticError,
  };
}

export function toCitations(chunks: RetrievedChunk[]): Citation[] {
  return chunks.map((c, i) => ({
    n: i + 1,
    id: c.document_id,
    title: c.title,
    author: c.author,
    lang: c.lang,
    year: c.year,
    url: c.url,
    pageUrl: `/obra/${c.document_id}`,
    score: Number(c.score),
  }));
}

export function buildContext(chunks: RetrievedChunk[], maxChars = 9000): string {
  const parts: string[] = [];
  let used = 0;
  chunks.forEach((c, i) => {
    const text = c.text.replace(/\s+/g, ' ').trim().slice(0, 1900);
    const block = `[${i + 1}] "${c.title}" — ${c.author}${c.year ? ` (${c.year})` : ''} [${c.lang}] — fonte: ${c.url}\n${text}`;
    if (used + block.length > maxChars && parts.length) return;
    parts.push(block);
    used += block.length;
  });
  return parts.join('\n\n---\n\n');
}

export const SYSTEM_PROMPT = `You are the research assistant of MarxistAI, a digital archive of Marx, Engels and Lenin in Portuguese and English.

Rules:
- Answer ONLY from the provided corpus excerpts. If they are insufficient, say so and suggest better search terms. Never invent citations, dates or works.
- Cite sources as [1], [2], etc. matching the excerpt numbers whenever you use a fact.
- Reply in the same language as the user's question (Portuguese or English).
- Be concise and faithful to the texts; mention author, work and year when useful.
- Do not use outside knowledge to make claims about the works.`;
