// Export the local SQLite corpus (../data/db/mia.db) into static files used by
// the static site (GitHub Pages / Vercel):
//
//   public/corpus/docs/<bucket>/<id>.json   one file per document (reader data)
//   public/corpus/catalog.json              compact metadata tuple list (browse)
//   data/corpus-stats.json                  precomputed stats & chart data
//
// Usage (from web/):
//   npm run export-corpus
//
// The generated files are committed to the repository so forks can build the
// site without the SQLite database.

import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(WEB_ROOT, '..');
const SQLITE_PATH = process.env.MIA_SQLITE || path.join(REPO_ROOT, 'data', 'db', 'mia.db');
const OUT_DIR = path.join(WEB_ROOT, 'public', 'corpus');
const DOCS_DIR = path.join(OUT_DIR, 'docs');
const STATS_PATH = path.join(WEB_ROOT, 'data', 'corpus-stats.json');
const BUCKET = 500;

if (!existsSync(SQLITE_PATH)) {
  console.error(`[export-corpus] SQLite database not found: ${SQLITE_PATH}`);
  process.exit(1);
}

const db = new DatabaseSync(SQLITE_PATH, { readOnly: true });
const rows = db
  .prepare(
    `SELECT id, url, lang, collection, author, title, heading, year, source_info,
            body, word_count
     FROM documents
     ORDER BY id ASC`,
  )
  .all();

function sourceOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'unknown';
  }
}

// Prepare output folders.
rmSync(OUT_DIR, { recursive: true, force: true });
mkdirSync(DOCS_DIR, { recursive: true });
const buckets = new Set(rows.map((r) => Math.floor(r.id / BUCKET)));
for (const b of buckets) mkdirSync(path.join(DOCS_DIR, String(b)), { recursive: true });
mkdirSync(path.dirname(STATS_PATH), { recursive: true });

const catalog = [];
let totalWords = 0;
const authorCount = new Map();
const authorWords = new Map();
const authorLongest = new Map();
const langCount = new Map();
const langWords = new Map();
const collectionCount = new Map();
const collectionWords = new Map();
const sourceCount = new Map();
const decadeCount = new Map();
const decadeLang = new Map();
let yearMin = null;
let yearMax = null;
const wordCounts = [];
const authorYear = new Map();

for (const r of rows) {
  const source = sourceOf(r.url);
  const year = r.year == null ? null : Number(r.year);
  const wc = Number(r.word_count) || 0;

  const doc = {
    id: r.id,
    url: r.url,
    lang: r.lang,
    collection: r.collection,
    author: r.author,
    title: r.title,
    heading: r.heading || '',
    year,
    source,
    source_info: r.source_info || '',
    word_count: wc,
    body: r.body || '',
  };
  writeFileSync(path.join(DOCS_DIR, String(Math.floor(r.id / BUCKET)), `${r.id}.json`), JSON.stringify(doc), 'utf8');

  catalog.push([r.id, r.title, r.author, r.lang, r.collection, source, year, wc]);

  totalWords += wc;
  authorCount.set(r.author, (authorCount.get(r.author) || 0) + 1);
  authorWords.set(r.author, (authorWords.get(r.author) || 0) + wc);
  authorLongest.set(r.author, Math.max(authorLongest.get(r.author) || 0, wc));
  langCount.set(r.lang, (langCount.get(r.lang) || 0) + 1);
  langWords.set(r.lang, (langWords.get(r.lang) || 0) + wc);
  collectionCount.set(r.collection, (collectionCount.get(r.collection) || 0) + 1);
  collectionWords.set(r.collection, (collectionWords.get(r.collection) || 0) + wc);
  sourceCount.set(source, (sourceCount.get(source) || 0) + 1);

  if (year != null && year >= 1500 && year <= 2100) {
    yearMin = yearMin == null ? year : Math.min(yearMin, year);
    yearMax = yearMax == null ? year : Math.max(yearMax, year);
  }
  if (year != null && year >= 1800 && year <= 2009) {
    decadeCount.set(Math.floor(year / 10) * 10, (decadeCount.get(Math.floor(year / 10) * 10) || 0) + 1);
    const key = Math.floor(year / 10) * 10;
    const cur = decadeLang.get(key) || { en: 0, pt: 0 };
    cur[r.lang] = (cur[r.lang] || 0) + 1;
    decadeLang.set(key, cur);
    const ay = authorYear.get(r.author) || { sum: 0, n: 0 };
    ay.sum += year;
    ay.n += 1;
    authorYear.set(r.author, ay);
  }
  wordCounts.push(wc);
}

writeFileSync(path.join(OUT_DIR, 'catalog.json'), JSON.stringify(catalog), 'utf8');

const desc = (m) => [...m.entries()].sort((a, b) => b[1] - a[1]);
const authorsList = desc(authorCount).map(([author, n]) => ({
  author,
  n,
  w: authorWords.get(author) || 0,
}));
const langsList = desc(langCount).map(([lang, n]) => ({ lang, n, w: langWords.get(lang) || 0 }));
const collectionsList = desc(collectionCount).map(([collection, n]) => ({
  collection,
  n,
  w: collectionWords.get(collection) || 0,
}));
const sourcesList = desc(sourceCount).map(([source, n]) => ({ source, n }));

const decades = [...decadeCount.entries()]
  .sort((a, b) => a[0] - b[0])
  .map(([decade, n]) => ({ decade, n }));
const decadeLangList = [...decadeLang.entries()]
  .sort((a, b) => a[0] - b[0])
  .map(([decade, v]) => ({ decade, en: v.en || 0, pt: v.pt || 0 }));

// Histogram buckets (same thresholds as the old SQL query).
function bucketOf(wc) {
  if (wc < 500) return 1;
  if (wc < 1000) return 2;
  if (wc < 2000) return 3;
  if (wc < 5000) return 4;
  if (wc < 10000) return 5;
  if (wc < 20000) return 6;
  if (wc < 50000) return 7;
  return 8;
}
const histMap = new Map();
for (const wc of wordCounts) histMap.set(bucketOf(wc), (histMap.get(bucketOf(wc)) || 0) + 1);
const histogram = [1, 2, 3, 4, 5, 6, 7, 8].map((bucket) => ({ bucket, n: histMap.get(bucket) || 0 }));
const sortedWords = [...wordCounts].sort((a, b) => a - b);
const medianWords = sortedWords.length
  ? sortedWords.length % 2
    ? sortedWords[(sortedWords.length - 1) / 2]
    : (sortedWords[sortedWords.length / 2 - 1] + sortedWords[sortedWords.length / 2]) / 2
  : 0;

const bubbles = [...authorYear.entries()]
  .map(([author, v]) => ({ author, n: authorCount.get(author) || 0, words: authorWords.get(author) || 0, avgYear: v.sum / v.n }))
  .sort((a, b) => b.n - a.n);

// Featured standalone works for the home page (same rules as the old SQL helper).
const FEATURED_PATTERNS = [
  /trabalho assalariado e capital|wage.?labou?r and capital/i,
  /^ludwig feuerbach e o fim/i,
  /on the jewish question/i,
  /manifesto do partido comunista|communist manifesto/i,
  /guerra civil em fran[çc]a|address of the general council/i,
  /^teses sobre feuerbach$|^theses on feuerbach/i,
];
const FEATURED_EXCLUDE = /pref[áa]cio|preface|anexo|appendix|introdu|draft|chapter|cap[íi]tulo|part\s+\d/i;
const titleCandidates = rows
  .filter((r) => /trabalh.*assalariado|wage.*labour.*and.*capital|ludwig feuerbach|jewish question|manifesto|guerra civil|civil war|feuerbach/i.test(r.title))
  .map((r) => ({ id: r.id, title: r.title, author: r.author, lang: r.lang, collection: r.collection, year: r.year == null ? null : Number(r.year), word_count: Number(r.word_count) || 0 }));
const featured = [];
const used = new Set();
for (const pat of FEATURED_PATTERNS) {
  const cands = titleCandidates
    .filter((r) => !used.has(r.id) && pat.test(r.title) && !FEATURED_EXCLUDE.test(r.title) && r.word_count >= 600)
    .sort((a, b) => b.word_count - a.word_count || a.id - b.id);
  if (cands[0]) {
    featured.push(cands[0]);
    used.add(cands[0].id);
  }
  if (featured.length >= 6) break;
}

const stats = {
  generated: new Date().toISOString().slice(0, 10),
  totals: {
    documents: rows.length,
    words: totalWords,
    authors: authorCount.size,
    languages: langCount.size,
    yearMin,
    yearMax,
  },
  byAuthor: authorsList,
  byLang: langsList,
  byCollection: collectionsList,
  sources: sourcesList,
  decades,
  decadeLang: decadeLangList,
  authorTotals: authorsList.map((a) => ({
    author: a.author,
    n: a.n,
    w: a.w,
    longest: authorLongest.get(a.author) || 0,
  })),
  histogram,
  medianWords,
  histogramTotal: rows.length,
  bubbles,
  featured,
};

writeFileSync(STATS_PATH, JSON.stringify(stats), 'utf8');
db.close();

const totalBytes = rows.reduce((s, r) => s + Buffer.byteLength(r.body || '', 'utf8'), 0);
console.log(
  `[export-corpus] ${rows.length} documents (${(totalBytes / 1024 / 1024).toFixed(1)} MB text) -> ${path.relative(WEB_ROOT, OUT_DIR)}`,
);
console.log(`[export-corpus] stats -> ${path.relative(WEB_ROOT, STATS_PATH)}`);
