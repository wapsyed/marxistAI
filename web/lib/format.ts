// Palette, number formatting and small display helpers.

/** Red + earth tones (charts and author colours). */
export const CHART = {
  red: '#B3261E',
  redDk: '#8A1C1C',
  terra: '#C8583E',
  coral: '#DD7A5F',
  ochre: '#C28E3C',
  olive: '#6E7B4B',
  sage: '#A3A380',
  umber: '#5A4636',
  taupe: '#A6968A',
  coffee: '#2B1D18',
  ink: '#241C18',
  muted: '#6B5D53',
  clay: '#EADCCB',
  line: '#E3D7C8',
} as const;

export const AUTHOR_COLORS: Record<string, string> = {
  marx: CHART.red,
  engels: CHART.ochre,
  'marx-engels': CHART.terra,
  lenin: CHART.olive,
  unknown: CHART.taupe,
};

export type AuthorKey = 'marx' | 'engels' | 'marx-engels' | 'lenin' | 'unknown';
export const AUTHOR_ORDER: AuthorKey[] = ['marx', 'engels', 'marx-engels', 'lenin', 'unknown'];

export function authorSlug(author: string): AuthorKey {
  return author in AUTHOR_COLORS ? (author as AuthorKey) : 'unknown';
}

export function formatNumber(n: number | string | null | undefined): string {
  const value = typeof n === 'string' ? Number(n) : n ?? 0;
  return new Intl.NumberFormat('pt-BR').format(Number.isFinite(value) ? value : 0);
}

export function formatNumberLocale(n: number | string | null | undefined, locale: 'pt' | 'en'): string {
  const value = typeof n === 'string' ? Number(n) : n ?? 0;
  const tag = locale === 'pt' ? 'pt-BR' : 'en-US';
  return new Intl.NumberFormat(tag).format(Number.isFinite(value) ? value : 0);
}

export function compactNumber(n: number | string | null | undefined, locale: 'pt' | 'en' = 'pt'): string {
  const value = typeof n === 'string' ? Number(n) : n ?? 0;
  if (!Number.isFinite(value)) return '0';
  const tag = locale === 'pt' ? 'pt-BR' : 'en-US';
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toLocaleString(tag, { maximumFractionDigits: 1 })} ${locale === 'pt' ? 'mi' : 'M'}`;
  }
  if (value >= 10_000) {
    return `${(value / 1_000).toLocaleString(tag, { maximumFractionDigits: 0 })} ${locale === 'pt' ? 'mil' : 'k'}`;
  }
  return formatNumberLocale(value, locale);
}

export function formatYear(year: number | null | undefined, unknown = 's.d.'): string {
  return year ? String(year) : unknown;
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
