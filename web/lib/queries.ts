import { dbQuery } from './db';
import { buildFtsInput } from './search';

export type AuthorStat = { author: string; n: number; w: number };
export type LangStat = { lang: string; n: number; w: number };
export type CollectionStat = { collection: string; n: number; w: number };
export type DecadeStat = { decade: number; n: number };

export type CorpusStats = {
  documents: number;
  words: number;
  authors: number;
  languages: number;
  yearMin: number | null;
  yearMax: number | null;
  chunks: number;
  embedded: number;
  byAuthor: AuthorStat[];
  byLang: LangStat[];
  byCollection: CollectionStat[];
  decades: DecadeStat[];
};

type RawDoc = {
  id: number;
  title: string;
  author: string;
  lang: string;
  collection: string;
  year: number | null;
  word_count: number;
};

const toNum = (v: unknown) => (typeof v === 'string' ? Number(v) : (v as number));

export async function getCorpusStats(): Promise<CorpusStats> {
  const [totals, chunkRow, authors, langs, collections, decades] = await Promise.all([
    dbQuery<{
      documents: number; words: string; authors: number; languages: number;
      year_min: number | null; year_max: number | null;
    }>(`
      SELECT count(*)::int AS documents,
             COALESCE(sum(word_count), 0)::bigint AS words,
             count(DISTINCT author)::int AS authors,
             count(DISTINCT lang)::int AS languages,
             min(year) FILTER (WHERE year BETWEEN 1500 AND 2100) AS year_min,
             max(year) FILTER (WHERE year BETWEEN 1500 AND 2100) AS year_max
      FROM documents
    `),
    dbQuery<{ chunks: number; embedded: number }>(`
      SELECT count(*)::int AS chunks, count(embedding)::int AS embedded FROM chunks
    `),
    dbQuery<{ author: string; n: number; w: string }>(`
      SELECT author, count(*)::int AS n, sum(word_count)::bigint AS w
      FROM documents GROUP BY author ORDER BY n DESC
    `),
    dbQuery<{ lang: string; n: number; w: string }>(`
      SELECT lang, count(*)::int AS n, sum(word_count)::bigint AS w
      FROM documents GROUP BY lang ORDER BY n DESC
    `),
    dbQuery<{ collection: string; n: number; w: string }>(`
      SELECT collection, count(*)::int AS n, sum(word_count)::bigint AS w
      FROM documents GROUP BY collection ORDER BY n DESC
    `),
    dbQuery<{ decade: number; n: number }>(`
      SELECT (year / 10) * 10 AS decade, count(*)::int AS n
      FROM documents
      WHERE year BETWEEN 1800 AND 2009
      GROUP BY 1 ORDER BY 1
    `),
  ]);

  const t = totals[0];
  return {
    documents: toNum(t?.documents),
    words: toNum(t?.words),
    authors: toNum(t?.authors),
    languages: toNum(t?.languages),
    yearMin: t?.year_min ?? null,
    yearMax: t?.year_max ?? null,
    chunks: toNum(chunkRow[0]?.chunks),
    embedded: toNum(chunkRow[0]?.embedded),
    byAuthor: authors.map((a) => ({ author: a.author, n: toNum(a.n), w: toNum(a.w) })),
    byLang: langs.map((l) => ({ lang: l.lang, n: toNum(l.n), w: toNum(l.w) })),
    byCollection: collections.map((c) => ({ collection: c.collection, n: toNum(c.n), w: toNum(c.w) })),
    decades: decades.map((d) => ({ decade: toNum(d.decade), n: toNum(d.n) })),
  };
}

export async function getTopWorks(limit = 10) {
  return dbQuery<RawDoc>(`
    SELECT id, title, author, lang, collection, year, word_count
    FROM documents
    ORDER BY word_count DESC, id ASC
    LIMIT $1
  `, [limit]);
}

export async function getAuthorTotals() {
  return dbQuery<{ author: string; n: number; w: string; longest: number | null }>(`
    SELECT author, count(*)::int AS n, sum(word_count)::bigint AS w, max(word_count) AS longest
    FROM documents GROUP BY author ORDER BY n DESC
  `);
}

// Curated standalone works (avoid chapter fragments, prefaces and drafts).
const FEATURED_PATTERNS: RegExp[] = [
  /trabalho assalariado e capital|wage.?labou?r and capital/i,
  /^ludwig feuerbach e o fim/i,
  /on the jewish question/i,
  /manifesto do partido comunista|communist manifesto/i,
  /guerra civil em fran[çc]a|address of the general council/i,
  /^teses sobre feuerbach$|^theses on feuerbach/i,
];
const FEATURED_EXCLUDE = /pref[áa]cio|preface|anexo|appendix|introdu|draft|chapter|cap[íi]tulo|part\s+\d/i;

export async function getFeaturedWorks(limit = 6): Promise<RawDoc[]> {
  const rows = await dbQuery<RawDoc>(`
    SELECT id, title, author, lang, collection, year, word_count
    FROM documents
    WHERE title ILIKE ANY($1::text[])
  `, [[
    '%trabalh%assalariado%', '%wage%labour%and%capital%', '%ludwig feuerbach%',
    '%jewish question%', '%manifesto%', '%guerra civil%', '%civil war%', '%feuerbach%',
  ]]);

  const picked: RawDoc[] = [];
  const used = new Set<number>();
  for (const pat of FEATURED_PATTERNS) {
    const candidates = rows
      .filter(
        (r) =>
          !used.has(r.id) &&
          pat.test(r.title) &&
          !FEATURED_EXCLUDE.test(r.title) &&
          r.word_count >= 600,
      )
      .sort((a, b) => {
        const diff = b.word_count - a.word_count;
        return diff !== 0 ? diff : a.id - b.id;
      });
    const best = candidates[0];
    if (best) {
      picked.push(best);
      used.add(best.id);
    }
    if (picked.length >= limit) break;
  }
  return picked;
}

export type SearchParams = {
  q: string;
  author?: string;
  lang?: string;
  collection?: string;
  year?: string;
};

export type SearchRow = {
  id: number;
  title: string;
  heading: string;
  author: string;
  lang: string;
  collection: string;
  year: number | null;
  word_count: number;
  url: string;
  rank: number;
  snippet: string;
};

export type SearchResult = {
  rows: SearchRow[];
  total: number;
  page: number;
  pages: number;
  perPage: number;
};

const ALLOWED_AUTHORS = new Set(['marx', 'engels', 'marx-engels', 'lenin', 'unknown']);
const ALLOWED_LANGS = new Set(['en', 'pt']);
const ALLOWED_COLLECTIONS = new Set(['archive/marx', 'archive/lenin', 'portugues/marx', 'portugues/lenin']);

export function sanitizeSearchParams(raw: Record<string, string | string[] | undefined>): SearchParams {
  const pick = (key: string) => {
    const v = raw[key];
    const s = Array.isArray(v) ? v[0] : v;
    return (s ?? '').trim();
  };
  const q = pick('q').slice(0, 300);
  const author = pick('autor');
  const lang = pick('idioma');
  const collection = pick('colecao');
  const yearRaw = pick('ano');
  const clean: SearchParams = { q };
  if (ALLOWED_AUTHORS.has(author)) clean.author = author;
  if (ALLOWED_LANGS.has(lang)) clean.lang = lang;
  if (ALLOWED_COLLECTIONS.has(collection)) clean.collection = collection;
  if (/^\d{4}$/.test(yearRaw)) clean.year = yearRaw;
  return clean;
}

export async function searchDocuments(
  params: SearchParams,
  page = 1,
  perPage = 10,
): Promise<SearchResult> {
  const qRaw = params.q.trim();
  if (!qRaw) return { rows: [], total: 0, page: 1, pages: 0, perPage };
  const q = buildFtsInput(qRaw) || qRaw;
  const safePage = Math.max(1, Math.min(page, 500));

  const values: unknown[] = [q];
  const filters: string[] = [];
  const add = (sql: string, value: unknown) => {
    values.push(value);
    filters.push(sql.replace('?', `$${values.length}`));
  };
  if (params.author) add('d.author = ?', params.author);
  if (params.lang) add('d.lang = ?', params.lang);
  if (params.collection) add('d.collection = ?', params.collection);
  if (params.year) add('d.year = ?', Number(params.year));
  const where = filters.length ? ` AND ${filters.join(' AND ')}` : '';

  const countParams = [...values];
  const limitPos = values.length + 1;
  const offsetPos = values.length + 2;
  const rowsParams = [...values, perPage, (safePage - 1) * perPage];

  const [countRows, rows] = await Promise.all([
    dbQuery<{ n: number }>(`
      WITH q AS (SELECT websearch_to_tsquery('simple', public.immutable_unaccent($1)) AS query)
      SELECT count(*)::int AS n
      FROM documents d, q
      WHERE d.fts @@ q.query${where}
    `, countParams),
    dbQuery<SearchRow>(`
      WITH q AS (SELECT websearch_to_tsquery('simple', public.immutable_unaccent($1)) AS query)
      SELECT d.id, d.title, d.heading, d.author, d.lang, d.collection, d.year,
             d.word_count, d.url,
             ts_rank(d.fts, q.query)::float8 AS rank,
             ts_headline('simple', d.body, q.query,
               'StartSel=«, StopSel=», MaxWords=40, MinWords=18, MaxFragments=2, FragmentDelimiter= … ')
               AS snippet
      FROM documents d, q
      WHERE d.fts @@ q.query${where}
      ORDER BY rank DESC, d.word_count DESC, d.id ASC
      LIMIT $${limitPos} OFFSET $${offsetPos}
    `, rowsParams),
  ]);

  const total = toNum(countRows[0]?.n ?? 0);
  return {
    rows,
    total,
    page: safePage,
    pages: Math.ceil(total / perPage),
    perPage,
  };
}

export type DocumentDetail = {
  id: number;
  url: string;
  lang: string;
  collection: string;
  author: string;
  title: string;
  heading: string;
  year: number | null;
  source_info: string;
  body: string;
  word_count: number;
  content_hash: string;
  fetched_at: string | null;
};

export async function getDocument(id: number): Promise<DocumentDetail | null> {
  if (!Number.isInteger(id) || id <= 0) return null;
  const rows = await dbQuery<DocumentDetail>(`
    SELECT id, url, lang, collection, author, title, heading, year, source_info,
           body, word_count, content_hash, fetched_at
    FROM documents WHERE id = $1
  `, [id]);
  return rows[0] ?? null;
}

export type RefItem = {
  id: number;
  slug: string;
  org: string;
  title: string;
  published: string | null;
  source_url: string | null;
  path: string | null;
};

export async function getReferences(): Promise<RefItem[]> {
  try {
    return await dbQuery<RefItem>(`
      SELECT id, slug, org, title, published, source_url, path
      FROM refs ORDER BY org ASC, title ASC
    `);
  } catch {
    return [];
  }
}

export async function getReference(slug: string): Promise<(RefItem & { body: string }) | null> {
  const rows = await dbQuery<RefItem & { body: string }>(`
    SELECT id, slug, org, title, published, source_url, path, body
    FROM refs WHERE slug = $1
  `, [slug]);
  return rows[0] ?? null;
}

export async function getRelatedWorks(author: string, excludeId: number, limit = 5) {
  return dbQuery<RawDoc>(`
    SELECT id, title, author, lang, collection, year, word_count
    FROM documents
    WHERE author = $1 AND id <> $2
    ORDER BY word_count DESC
    LIMIT $3
  `, [author, excludeId, limit]);
}

// ---------------------------------------------------------------------------
// Nature-style figures data
// ---------------------------------------------------------------------------

export type ScatterPoint = { year: number; words: number; author: string };
export type HistogramBin = { bucket: number; n: number };
export type BoxStat = {
  author: string;
  n: number;
  p05: number;
  p25: number;
  p50: number;
  p75: number;
  p95: number;
};
export type DecadeLang = { decade: number; en: number; pt: number };

export type StructureData = {
  scatter: ScatterPoint[];
  scatterTotal: number;
  histogram: HistogramBin[];
  boxes: BoxStat[];
  medianWords: number;
};

export async function getDecadeLang(): Promise<DecadeLang[]> {
  const rows = await dbQuery<{ decade: number; en: number; pt: number }>(`
    SELECT (year / 10) * 10 AS decade,
           count(*) FILTER (WHERE lang = 'en')::int AS en,
           count(*) FILTER (WHERE lang = 'pt')::int AS pt
    FROM documents
    WHERE year BETWEEN 1800 AND 2009
    GROUP BY 1
    ORDER BY 1
  `);
  return rows.map((r) => ({ decade: toNum(r.decade), en: toNum(r.en), pt: toNum(r.pt) }));
}

export async function getStructureData(maxPoints = 1600): Promise<StructureData> {
  const [scatterRows, histogramRows, boxRows, medianRows] = await Promise.all([
    dbQuery<{ year: number; word_count: number; author: string }>(`
      SELECT year, word_count, author
      FROM documents
      WHERE year BETWEEN 1800 AND 2009 AND word_count >= 100
      ORDER BY id
    `),
    dbQuery<{ bucket: number; n: number }>(`
      SELECT CASE
               WHEN word_count < 500 THEN 1
               WHEN word_count < 1000 THEN 2
               WHEN word_count < 2000 THEN 3
               WHEN word_count < 5000 THEN 4
               WHEN word_count < 10000 THEN 5
               WHEN word_count < 20000 THEN 6
               WHEN word_count < 50000 THEN 7
               ELSE 8
             END AS bucket,
             count(*)::int AS n
      FROM documents
      GROUP BY 1
      ORDER BY 1
    `),
    dbQuery<{
      author: string; n: number; p05: number; p25: number; p50: number; p75: number; p95: number;
    }>(`
      SELECT author, count(*)::int AS n,
             percentile_cont(0.05) WITHIN GROUP (ORDER BY word_count)::float8 AS p05,
             percentile_cont(0.25) WITHIN GROUP (ORDER BY word_count)::float8 AS p25,
             percentile_cont(0.5)  WITHIN GROUP (ORDER BY word_count)::float8 AS p50,
             percentile_cont(0.75) WITHIN GROUP (ORDER BY word_count)::float8 AS p75,
             percentile_cont(0.95) WITHIN GROUP (ORDER BY word_count)::float8 AS p95
      FROM documents
      GROUP BY author
      ORDER BY n DESC
    `),
    dbQuery<{ median: number }>(`
      SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY word_count)::float8 AS median
      FROM documents
    `),
  ]);

  const step = Math.max(1, Math.ceil(scatterRows.length / maxPoints));
  const scatter = scatterRows
    .filter((_, i) => i % step === 0)
    .map((r) => ({ year: toNum(r.year), words: toNum(r.word_count), author: r.author }));

  const binMap = new Map(histogramRows.map((r) => [toNum(r.bucket), toNum(r.n)]));
  const histogram: HistogramBin[] = [1, 2, 3, 4, 5, 6, 7, 8].map((bucket) => ({
    bucket,
    n: binMap.get(bucket) ?? 0,
  }));

  const boxes: BoxStat[] = boxRows.map((r) => ({
    author: r.author,
    n: toNum(r.n),
    p05: toNum(r.p05),
    p25: toNum(r.p25),
    p50: toNum(r.p50),
    p75: toNum(r.p75),
    p95: toNum(r.p95),
  }));

  return {
    scatter,
    scatterTotal: scatterRows.length,
    histogram,
    boxes,
    medianWords: toNum(medianRows[0]?.median ?? 0),
  };
}
