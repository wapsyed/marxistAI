// Local corpus statistics, precomputed at export time by
// scripts/export-corpus.mjs from the SQLite database. No database is needed
// at build or runtime: the site is fully static.

import { readFileSync } from 'node:fs';
import path from 'node:path';

export type AuthorStat = { author: string; n: number; w: number };
export type LangStat = { lang: string; n: number; w: number };
export type CollectionStat = { collection: string; n: number; w: number };
export type SourceStat = { source: string; n: number };
export type DecadeStat = { decade: number; n: number };
export type DecadeLang = { decade: number; en: number; pt: number };
export type HistogramBin = { bucket: number; n: number };
export type BubbleStat = { author: string; n: number; words: number; avgYear: number };

export type CorpusStats = {
  documents: number;
  words: number;
  authors: number;
  languages: number;
  yearMin: number | null;
  yearMax: number | null;
  byAuthor: AuthorStat[];
  byLang: LangStat[];
  byCollection: CollectionStat[];
  decades: DecadeStat[];
};

export type FeaturedWork = {
  id: number;
  title: string;
  author: string;
  lang: string;
  collection: string;
  year: number | null;
  word_count: number;
};

export type CorpusStatsFile = {
  generated: string;
  totals: {
    documents: number;
    words: number;
    authors: number;
    languages: number;
    yearMin: number | null;
    yearMax: number | null;
  };
  byAuthor: AuthorStat[];
  byLang: LangStat[];
  byCollection: CollectionStat[];
  sources: SourceStat[];
  decades: DecadeStat[];
  decadeLang: DecadeLang[];
  authorTotals: { author: string; n: number; w: number; longest: number }[];
  histogram: HistogramBin[];
  medianWords: number;
  histogramTotal: number;
  bubbles: BubbleStat[];
  featured: FeaturedWork[];
};

let cached: CorpusStatsFile | null = null;

export function loadCorpusStats(): CorpusStatsFile {
  if (!cached) {
    const file = path.join(process.cwd(), 'data', 'corpus-stats.json');
    cached = JSON.parse(readFileSync(file, 'utf8')) as CorpusStatsFile;
  }
  return cached;
}

export function getFacets() {
  const s = loadCorpusStats();
  return {
    authors: s.byAuthor.map((a) => ({ key: a.author, n: a.n })),
    sources: s.sources.map((x) => ({ key: x.source, n: x.n })),
    langs: s.byLang.map((x) => ({ key: x.lang, n: x.n })),
    collections: s.byCollection.map((x) => ({ key: x.collection, n: x.n })),
  };
}

export async function getCorpusStats(): Promise<CorpusStats> {
  const s = loadCorpusStats();
  return {
    documents: s.totals.documents,
    words: s.totals.words,
    authors: s.totals.authors,
    languages: s.totals.languages,
    yearMin: s.totals.yearMin,
    yearMax: s.totals.yearMax,
    byAuthor: s.byAuthor,
    byLang: s.byLang,
    byCollection: s.byCollection,
    decades: s.decades,
  };
}

export async function getFeaturedWorks(limit = 6): Promise<FeaturedWork[]> {
  return loadCorpusStats().featured.slice(0, limit);
}

export async function getAuthorTotals() {
  return loadCorpusStats().authorTotals;
}

export async function getDecadeLang(): Promise<DecadeLang[]> {
  return loadCorpusStats().decadeLang;
}
