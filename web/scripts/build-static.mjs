// Post-build step for the static site (GitHub Pages / Vercel mirror).
//
// 1. Generates one static HTML file per document under out/<locale>/obra/<id>/
//    (kept small: the PT file carries the text for Pagefind indexing and
//    redirects to the client reader; the EN file is a tiny redirect stub).
// 2. Runs Pagefind on out/ to build the client-side full-text search index in
//    out/pagefind/.
//
// Run automatically by `npm run build` (after `next build`).

import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createIndex, close } from 'pagefind';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(WEB_ROOT, 'out');
const CATALOG_PATH = path.join(WEB_ROOT, 'public', 'corpus', 'catalog.json');
const DOCS_DIR = path.join(WEB_ROOT, 'public', 'corpus', 'docs');
const BUCKET = 500;

if (!existsSync(OUT_DIR)) {
  console.error('[build-static] out/ not found — run "next build" first.');
  process.exit(1);
}
if (!existsSync(CATALOG_PATH)) {
  console.error('[build-static] public/corpus/catalog.json not found — run "npm run export-corpus".');
  process.exit(1);
}

const catalog = JSON.parse(readFileSync(CATALOG_PATH, 'utf8'));

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function paragraphsOf(body) {
  return String(body || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .filter((p, i) => !(i === 0 && /^(MIA\s*>\s*)?Biblioteca\s*>/i.test(p)))
    .map((p) => `<p>${esc(p.replace(/\s*\n\s*/g, ' '))}</p>`)
    .join('\n');
}

function redirectStub(locale, id, title) {
  const href = `../?id=${id}`;
  return `<!doctype html>
<html lang="${locale === 'pt' ? 'pt' : 'en'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · MarxistAI</title>
<meta http-equiv="refresh" content="0; url=${href}">
<link rel="canonical" href="${href}">
</head>
<body>
<p><a href="${href}">${esc(title)}</a></p>
</body>
</html>
`;
}

function indexedStub(doc) {
  const id = doc.id;
  const href = `../?id=${id}`;
  const year = doc.year == null ? '' : String(doc.year);
  const lang = doc.lang === 'pt' ? 'pt' : 'en';
  const head = [
    `<meta charset="utf-8">`,
    `<meta name="viewport" content="width=device-width, initial-scale=1">`,
    `<title>${esc(doc.title)} · MarxistAI</title>`,
    `<meta http-equiv="refresh" content="0; url=${href}">`,
    `<link rel="canonical" href="${href}">`,
    `<meta data-pagefind-meta="id[content]" content="${id}">`,
    `<meta data-pagefind-meta="author[content]" content="${esc(doc.author)}">`,
    `<meta data-pagefind-meta="year[content]" content="${esc(year)}">`,
    `<meta data-pagefind-meta="lang[content]" content="${esc(doc.lang)}">`,
    `<meta data-pagefind-meta="collection[content]" content="${esc(doc.collection)}">`,
    `<meta data-pagefind-meta="source[content]" content="${esc(doc.source || '')}">`,
    `<meta data-pagefind-meta="words[content]" content="${doc.word_count}">`,
    `<meta data-pagefind-meta="orig[content]" content="${esc(doc.url)}">`,
    `<meta data-pagefind-meta="heading[content]" content="${esc(doc.heading || '')}">`,
    `<meta data-pagefind-filter="author:${esc(doc.author)}">`,
    `<meta data-pagefind-filter="lang:${esc(doc.lang)}">`,
    `<meta data-pagefind-filter="collection:${esc(doc.collection)}">`,
    `<meta data-pagefind-filter="source:${esc(doc.source || 'unknown')}">`,
    `<meta data-pagefind-filter="year:${year || 'none'}">`,
  ].join('\n');
  return `<!doctype html>
<html lang="${lang}">
<head>
${head}
</head>
<body>
<main data-pagefind-body>
<h1 data-pagefind-meta="title">${esc(doc.title)}</h1>
${doc.heading && doc.heading !== doc.title ? `<p>${esc(doc.heading)}</p>` : ''}
${paragraphsOf(doc.body)}
</main>
</body>
</html>
`;
}

const t0 = Date.now();
let n = 0;
for (const row of catalog) {
  const [id] = row;
  const docPath = path.join(DOCS_DIR, String(Math.floor(id / BUCKET)), `${id}.json`);
  if (!existsSync(docPath)) continue;
  const doc = JSON.parse(readFileSync(docPath, 'utf8'));

  for (const locale of ['pt', 'en']) {
    const dir = path.join(OUT_DIR, locale, 'obra', String(id));
    mkdirSync(dir, { recursive: true });
    const html = locale === 'pt' ? indexedStub(doc) : redirectStub(locale, id, doc.title);
    writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
  }
  n += 1;
  if (n % 4000 === 0) console.log(`[build-static] ${n}/${catalog.length} document pages…`);
}
console.log(`[build-static] ${n} document pages written (${((Date.now() - t0) / 1000).toFixed(1)}s)`);

// Next's static export writes RSC prefetch payloads for the [locale] segment
// under `__next.$d$locale/.../__PAGE__.txt`, but links request the flattened
// sibling `__next.$d$locale.__PAGE__.txt`. Copy them so prefetch works on
// plain static hosts (GitHub Pages).
function flattenLocaleRsc(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const full = path.join(dir, entry.name);
    if (entry.name === '__next.$d$locale') {
      const stack = [full];
      while (stack.length) {
        const cur = stack.pop();
        for (const x of readdirSync(cur, { withFileTypes: true })) {
          const f = path.join(cur, x.name);
          if (x.isDirectory()) stack.push(f);
          else if (x.name === '__PAGE__.txt') {
            const rel = path.relative(full, f).split(path.sep);
            const target = path.join(
              dir,
              ['__next.$d$locale', ...rel.slice(0, -1), '__PAGE__.txt'].join('.'),
            );
            writeFileSync(target, readFileSync(f));
          }
        }
      }
    } else {
      flattenLocaleRsc(full);
    }
  }
}
flattenLocaleRsc(OUT_DIR);
writeFileSync(path.join(OUT_DIR, '.nojekyll'), '', 'utf8');

// Run Pagefind on the exported site (via its Node API, cross-platform).
const t1 = Date.now();
const pfDir = path.join(OUT_DIR, 'pagefind');
try {
  const created = await createIndex({ maxFragments: 32, verbose: false });
  if (created.errors?.length) throw new Error(created.errors.join('; '));
  const index = created.index;
  if (!index) throw new Error('Pagefind did not return an index');
  const indexed = await index.addDirectory({ path: 'out', glob: '**/*.html' });
  if (indexed.errors?.length) throw new Error(indexed.errors.join('; '));
  const written = await index.writeFiles({ outputPath: 'out/pagefind' });
  if (written.errors?.length) throw new Error(written.errors.join('; '));
  await index.deleteIndex();
  await close();
  console.log(`[build-static] Pagefind indexed ${indexed.page_count} pages → ${path.relative(WEB_ROOT, written.outputPath || pfDir)}`);
} catch (err) {
  console.error('[build-static] Pagefind failed:', err);
  process.exit(1);
}
let pfBytes = 0;
let pfFiles = 0;
function walk(dir) {
  for (const name of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, name.name);
    if (name.isDirectory()) walk(full);
    else {
      pfFiles += 1;
      pfBytes += statSync(full).size;
    }
  }
}
if (existsSync(pfDir)) walk(pfDir);
console.log(
  `[build-static] Pagefind index: ${pfFiles} files, ${(pfBytes / 1024 / 1024).toFixed(1)} MB (${((Date.now() - t1) / 1000).toFixed(1)}s)`,
);
