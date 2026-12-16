import { dbQuery } from './db';

const toNum = (v: unknown) => (typeof v === 'string' ? Number(v) : (v as number));

export type HistogramBin = { bucket: number; n: number };
export type HistogramData = { histogram: HistogramBin[]; medianWords: number; total: number };

export async function getHistogramData(): Promise<HistogramData> {
  const [rows, medianRows] = await Promise.all([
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
    dbQuery<{ median: number }>(`
      SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY word_count)::float8 AS median
      FROM documents
    `),
  ]);
  const map = new Map(rows.map((r) => [toNum(r.bucket), toNum(r.n)]));
  const histogram: HistogramBin[] = [1, 2, 3, 4, 5, 6, 7, 8].map((bucket) => ({
    bucket,
    n: map.get(bucket) ?? 0,
  }));
  return {
    histogram,
    medianWords: toNum(medianRows[0]?.median ?? 0),
    total: histogram.reduce((s, h) => s + h.n, 0),
  };
}

export type BubbleStat = { author: string; n: number; words: number; avgYear: number };

export async function getBubbleStats(): Promise<BubbleStat[]> {
  const rows = await dbQuery<{ author: string; n: number; words: string; avg_year: number }>(`
    SELECT author,
           count(*)::int AS n,
           sum(word_count)::bigint AS words,
           avg(year) FILTER (WHERE year BETWEEN 1800 AND 2009)::float8 AS avg_year
    FROM documents
    GROUP BY author
    HAVING avg(year) FILTER (WHERE year BETWEEN 1800 AND 2009) IS NOT NULL
    ORDER BY n DESC
  `);
  return rows.map((r) => ({
    author: r.author,
    n: toNum(r.n),
    words: toNum(r.words),
    avgYear: toNum(r.avg_year),
  }));
}
