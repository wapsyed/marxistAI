export const AUTHOR_NAMES: Record<string, string> = {
  marx: 'Karl Marx',
  engels: 'Friedrich Engels',
  'marx-engels': 'Karl Marx & Friedrich Engels',
  lenin: 'V. I. Lenin',
  unknown: 'Autoria não identificada',
};

export const AUTHOR_SHORT: Record<string, string> = {
  marx: 'Marx',
  engels: 'Engels',
  'marx-engels': 'Marx & Engels',
  lenin: 'Lenin',
  unknown: 'Desconhecido',
};

export const AUTHOR_ORDER = ['marx', 'engels', 'marx-engels', 'lenin', 'unknown'];

export const AUTHOR_TAGLINES: Record<string, string> = {
  marx: 'Crítica da economia política, materialismo histórico e luta de classes.',
  engels: 'Dialética da natureza, origem da família e crítica do socialismo utópico.',
  'marx-engels': 'Obras escritas em parceria, do Manifesto Comunista à Ideologia Alemã.',
  lenin: 'Imperialismo, teoria do Estado, organização revolucionária e tática.',
  unknown: 'Textos do arquivo cuja autoria não foi identificada automaticamente.',
};

export const AUTHOR_COLORS: Record<string, string> = {
  marx: '#B81D24',
  engels: '#0F2B4C',
  'marx-engels': '#0072B2',
  lenin: '#AE7EB8',
  unknown: '#8A99A8',
};

export const LANG_NAMES: Record<string, string> = {
  en: 'English',
  pt: 'Português',
};

export const COLLECTION_NAMES: Record<string, string> = {
  'archive/marx': 'Marx & Engels · English',
  'archive/lenin': 'Lenin · English',
  'portugues/marx': 'Marx & Engels · Português',
  'portugues/lenin': 'Lenin · Português',
};

export function authorName(author: string): string {
  return AUTHOR_NAMES[author] ?? author;
}

export function authorShort(author: string): string {
  return AUTHOR_SHORT[author] ?? author;
}

export function authorSlug(author: string): string {
  return AUTHOR_COLORS[author] ? author : 'unknown';
}

export function collectionName(collection: string): string {
  return COLLECTION_NAMES[collection] ?? collection;
}

export function formatNumber(n: number | string | null | undefined): string {
  const value = typeof n === 'string' ? Number(n) : n ?? 0;
  return new Intl.NumberFormat('pt-BR').format(Number.isFinite(value) ? value : 0);
}

export function compactNumber(n: number | string | null | undefined): string {
  const value = typeof n === 'string' ? Number(n) : n ?? 0;
  if (!Number.isFinite(value)) return '0';
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mi`;
  }
  if (value >= 10_000) return `${(value / 1_000).toLocaleString('pt-BR', { maximumFractionDigits: 0 })} mil`;
  return formatNumber(value);
}

export function wordsLabel(n: number | string | null | undefined): string {
  const value = typeof n === 'string' ? Number(n) : n ?? 0;
  return `${formatNumber(value)} ${value === 1 ? 'palavra' : 'palavras'}`;
}

export function formatYear(year: number | null | undefined): string {
  return year ? String(year) : 's.d.';
}

const SOURCE_LABELS = [
  'Written', 'Published', 'Source', 'Translated', 'Transcription', 'HTML Markup',
  'Public Domain', 'First Published', 'First published', 'Date', 'Original',
  'Translation', 'Translated by', 'Edited', 'Online', 'Scanned', 'Transcribed',
  'Transcriber', 'Copyleft', 'Copyright', 'Publisher', 'Published in', 'HTML',
  'Markup', 'Proofread', 'Notes', 'Note',
];

const LABEL_RE = new RegExp(`(?=(?:${SOURCE_LABELS.join('|')}):)`, 'g');

/** Break a MIA bibliographic info blob into display lines. */
export function sourceLines(sourceInfo: string): { label: string; value: string }[] {
  if (!sourceInfo) return [];
  const parts = sourceInfo
    .split(LABEL_RE)
    .map((s) => s.trim())
    .filter(Boolean);
  const out: { label: string; value: string }[] = [];
  for (const part of parts) {
    const idx = part.indexOf(':');
    if (idx > 0 && idx < 32) {
      const label = part.slice(0, idx).trim();
      const value = part.slice(idx + 1).trim();
      if (value) out.push({ label, value });
      else out.push({ label: part, value: '' });
    } else {
      out.push({ label: '', value: part });
    }
  }
  return out;
}

export function truncate(text: string, max = 160): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}
