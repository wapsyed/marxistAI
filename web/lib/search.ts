// Text helpers shared by full-text search and lexical RAG fallback.

const STOPWORDS = new Set([
  // Portuguese
  'a', 'o', 'as', 'os', 'e', 'de', 'da', 'do', 'das', 'dos', 'em', 'no', 'na',
  'nos', 'nas', 'um', 'uma', 'uns', 'umas', 'para', 'por', 'pelo', 'pela',
  'que', 'com', 'sem', 'ao', 'aos', 'se', 'nao', 'the',
  // English
  'of', 'and', 'to', 'in', 'on', 'for', 'an', 'is', 'are', 'with', 'by',
  'from', 'at', 'or', 'be', 'it', 'its', 'this', 'that', 'was', 'were',
  'but', 'not', 'have', 'has', 'had', 'their', 'his', 'her', 'they', 'we',
  'you',
]);

function normaliseToken(token: string): string {
  return token
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]/gu, '');
}

/**
 * Prepare a user query for PostgreSQL websearch_to_tsquery.
 * Stopwords are dropped so ts_headline doesn't highlight every "de"/"the";
 * quoted phrases and all-stopword queries are passed through unchanged.
 */
export function buildFtsInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.includes('"')) return trimmed;
  const tokens = trimmed.split(/\s+/).filter(Boolean);
  const meaningful = tokens.filter((t) => {
    const norm = normaliseToken(t);
    return norm.length > 0 && !STOPWORDS.has(norm);
  });
  return (meaningful.length ? meaningful : tokens).join(' ');
}
