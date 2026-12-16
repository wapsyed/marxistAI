// Sync the local SQLite corpus (../data/db/mia.db) into Neon Postgres
// (full-text search + pgvector chunks) and generate AI Gateway embeddings.
//
// Usage:
//   node --env-file=.env.local scripts/sync.mjs [--no-embeddings] [--docs-only]
//
// Idempotent and incremental: documents/chunks are upserted by id, stale rows
// are removed, and embeddings are only generated for chunks missing one.

import { DatabaseSync } from 'node:sqlite';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const SQLITE_PATH = process.env.MIA_SQLITE || path.join(REPO_ROOT, 'data', 'db', 'mia.db');

const args = new Set(process.argv.slice(2));
const SKIP_EMBEDDINGS = args.has('--no-embeddings');
const DOCS_ONLY = args.has('--docs-only');

const EMBED_MODEL = process.env.EMBED_MODEL || 'openai/text-embedding-3-small';
const GATEWAY_URL = 'https://ai-gateway.vercel.sh/v1';

const SCHEMA_SQL = `
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE OR REPLACE FUNCTION public.immutable_unaccent(text)
RETURNS text LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT AS
$$ SELECT public.unaccent('public.unaccent', $1) $$;

CREATE TABLE IF NOT EXISTS documents (
  id integer PRIMARY KEY,
  url text NOT NULL UNIQUE,
  lang text NOT NULL,
  collection text NOT NULL,
  author text NOT NULL,
  title text NOT NULL,
  heading text NOT NULL DEFAULT '',
  year integer,
  source_info text NOT NULL DEFAULT '',
  body text NOT NULL,
  word_count integer NOT NULL,
  content_hash text NOT NULL,
  raw_path text,
  fetched_at text,
  fts tsvector GENERATED ALWAYS AS (
    to_tsvector('simple', public.immutable_unaccent(
      coalesce(title, '') || ' ' || coalesce(heading, '') || ' ' || coalesce(body, '')
    ))
  ) STORED
);
CREATE INDEX IF NOT EXISTS documents_fts_idx ON documents USING GIN (fts);
CREATE INDEX IF NOT EXISTS documents_author_idx ON documents (author);
CREATE INDEX IF NOT EXISTS documents_lang_idx ON documents (lang);
CREATE INDEX IF NOT EXISTS documents_collection_idx ON documents (collection);
CREATE INDEX IF NOT EXISTS documents_year_idx ON documents (year);

CREATE TABLE IF NOT EXISTS chunks (
  id integer PRIMARY KEY,
  document_id integer NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  seq integer NOT NULL,
  text text NOT NULL,
  char_start integer,
  char_end integer,
  token_estimate integer,
  embedding vector(1536)
);
CREATE INDEX IF NOT EXISTS chunks_doc_idx ON chunks (document_id);
CREATE INDEX IF NOT EXISTS chunks_embedding_idx ON chunks USING hnsw (embedding vector_cosine_ops);

CREATE TABLE IF NOT EXISTS refs (
  id serial PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  org text NOT NULL,
  title text NOT NULL,
  published text,
  source_url text,
  path text,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
`;

function log(...a) {
  console.log(`[sync ${new Date().toISOString().slice(11, 19)}]`, ...a);
}

function chunked(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

function buildInsert(table, columns, rows, conflictClause) {
  const params = [];
  const tuples = [];
  let p = 1;
  for (const row of rows) {
    const ph = [];
    for (let i = 0; i < columns.length; i++) {
      ph.push(`$${p++}`);
      params.push(row[i]);
    }
    tuples.push(`(${ph.join(', ')})`);
  }
  return {
    text: `INSERT INTO ${table} (${columns.join(', ')}) VALUES ${tuples.join(', ')} ${conflictClause}`,
    params,
  };
}

async function main() {
  if (!existsSync(SQLITE_PATH)) {
    throw new Error(`SQLite database not found: ${SQLITE_PATH}`);
  }
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is missing (run: vercel env pull .env.local)');
  }

  const sqlite = new DatabaseSync(SQLITE_PATH, { readOnly: true });
  const client = new pg.Client({
    connectionString: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL,
  });
  await client.connect();

  log('Applying schema...');
  await client.query(SCHEMA_SQL);

  // ---------- read a consistent snapshot from SQLite ----------
  // The crawler may be appending documents/chunks concurrently; a single read
  // transaction gives us a snapshot where every chunk's document exists.
  sqlite.exec('BEGIN');
  const docs = sqlite
    .prepare(
      `SELECT id, url, lang, collection, author, title, heading, year, source_info,
              body, word_count, content_hash, raw_path, fetched_at
       FROM documents ORDER BY id`,
    )
    .all();
  let chunks = [];
  if (!DOCS_ONLY) {
    chunks = sqlite
      .prepare(
        `SELECT id, document_id, seq, text, char_start, char_end, token_estimate
         FROM chunks ORDER BY id`,
      )
      .all();
  }
  sqlite.exec('COMMIT');
  log(`Local documents: ${docs.length}${DOCS_ONLY ? '' : `, chunks: ${chunks.length}`}`);

  const DOC_COLS = [
    'id', 'url', 'lang', 'collection', 'author', 'title', 'heading', 'year',
    'source_info', 'body', 'word_count', 'content_hash', 'raw_path', 'fetched_at',
  ];
  const DOC_CONFLICT = `ON CONFLICT (id) DO UPDATE SET
    url = EXCLUDED.url, lang = EXCLUDED.lang, collection = EXCLUDED.collection,
    author = EXCLUDED.author, title = EXCLUDED.title, heading = EXCLUDED.heading,
    year = EXCLUDED.year, source_info = EXCLUDED.source_info, body = EXCLUDED.body,
    word_count = EXCLUDED.word_count, content_hash = EXCLUDED.content_hash,
    raw_path = EXCLUDED.raw_path, fetched_at = EXCLUDED.fetched_at`;

  let n = 0;
  for (const batch of chunked(docs, 20)) {
    const q = buildInsert(
      'documents',
      DOC_COLS,
      batch.map((d) => [
        d.id, d.url, d.lang, d.collection, d.author, d.title, d.heading ?? '',
        d.year ?? null, d.source_info ?? '', d.body, d.word_count,
        d.content_hash, d.raw_path ?? null, d.fetched_at ?? null,
      ]),
      DOC_CONFLICT,
    );
    await client.query(q.text, q.params);
    n += batch.length;
    if (n % 400 < 20) log(`  documents upserted: ${n}/${docs.length}`);
  }
  log(`Documents upserted: ${n}`);

  // ---------- chunks ----------
  if (!DOCS_ONLY) {
    const CHUNK_COLS = ['id', 'document_id', 'seq', 'text', 'char_start', 'char_end', 'token_estimate'];
    const CHUNK_CONFLICT = `ON CONFLICT (id) DO UPDATE SET
      document_id = EXCLUDED.document_id, seq = EXCLUDED.seq, text = EXCLUDED.text,
      char_start = EXCLUDED.char_start, char_end = EXCLUDED.char_end,
      token_estimate = EXCLUDED.token_estimate,
      embedding = CASE
        WHEN chunks.document_id = EXCLUDED.document_id AND chunks.text = EXCLUDED.text
        THEN chunks.embedding ELSE NULL END`;

    let nc = 0;
    for (const batch of chunked(chunks, 120)) {
      const q = buildInsert(
        'chunks',
        CHUNK_COLS,
        batch.map((c) => [
          c.id, c.document_id, c.seq, c.text, c.char_start ?? null,
          c.char_end ?? null, c.token_estimate ?? null,
        ]),
        CHUNK_CONFLICT,
      );
      await client.query(q.text, q.params);
      nc += batch.length;
      if (nc % 3000 < 120) log(`  chunks upserted: ${nc}/${chunks.length}`);
    }
    log(`Chunks upserted: ${nc}`);
  }

  // ---------- remove stale rows ----------
  const localDocIds = new Set(docs.map((d) => d.id));
  const remoteDocs = (await client.query('SELECT id FROM documents')).rows.map((r) => r.id);
  const staleDocs = remoteDocs.filter((id) => !localDocIds.has(id));
  for (const batch of chunked(staleDocs, 500)) {
    await client.query('DELETE FROM documents WHERE id = ANY($1::int[])', [batch]);
  }
  if (staleDocs.length) log(`Removed stale documents: ${staleDocs.length}`);

  if (!DOCS_ONLY) {
    const localChunkIds = new Set(chunks.map((c) => c.id));
    const remoteChunks = (await client.query('SELECT id FROM chunks')).rows.map((r) => r.id);
    const staleChunks = remoteChunks.filter((id) => !localChunkIds.has(id));
    for (const batch of chunked(staleChunks, 1000)) {
      await client.query('DELETE FROM chunks WHERE id = ANY($1::int[])', [batch]);
    }
    if (staleChunks.length) log(`Removed stale chunks: ${staleChunks.length}`);
  }

  // ---------- embeddings ----------
  if (!SKIP_EMBEDDINGS && !DOCS_ONLY) {
    await generateEmbeddings(client);
  }

  const counts = await client.query(`
    SELECT
      (SELECT count(*) FROM documents) AS documents,
      (SELECT count(*) FROM chunks) AS chunks,
      (SELECT count(*) FROM chunks WHERE embedding IS NOT NULL) AS embedded
  `);
  log('Done:', JSON.stringify(counts.rows[0]));
  await client.end();
  sqlite.close();
}

async function generateEmbeddings(client) {
  const token = process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN;
  if (!token) {
    log('No AI_GATEWAY_API_KEY / VERCEL_OIDC_TOKEN; skipping embeddings.');
    return;
  }
  const missing = (
    await client.query('SELECT id, text FROM chunks WHERE embedding IS NULL ORDER BY id')
  ).rows;
  if (!missing.length) {
    log('All chunks already have embeddings.');
    return;
  }
  log(`Generating embeddings for ${missing.length} chunks with ${EMBED_MODEL}...`);

  let disabled = false;
  let done = 0;
  const batches = chunked(missing, 80);
  const started = Date.now();

  async function embedBatch(batch) {
    if (disabled) return;
    const input = batch.map((c) => c.text);
    let attempt = 0;
    while (true) {
      attempt++;
      try {
        const res = await fetch(`${GATEWAY_URL}/embeddings`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ model: EMBED_MODEL, input }),
        });
        if (res.status === 401 || res.status === 403) {
          const body = await res.text();
          log(`!! Embeddings disabled (HTTP ${res.status}): ${body.slice(0, 300)}`);
          disabled = true;
          return;
        }
        if (!res.ok) {
          if (attempt <= 4 && (res.status === 429 || res.status >= 500)) {
            await new Promise((r) => setTimeout(r, 1500 * attempt));
            continue;
          }
          const body = await res.text();
          throw new Error(`embeddings HTTP ${res.status}: ${body.slice(0, 300)}`);
        }
        const data = await res.json();
        const rows = data.data || [];
        if (rows.length !== batch.length) {
          throw new Error(`embedding count mismatch: ${rows.length} != ${batch.length}`);
        }
        const ids = [];
        const vecs = [];
        for (let i = 0; i < batch.length; i++) {
          ids.push(batch[i].id);
          vecs.push('[' + rows[i].embedding.join(',') + ']');
        }
        await client.query(
          `UPDATE chunks c SET embedding = v.emb::vector
           FROM unnest($1::int[], $2::text[]) AS v(id, emb)
           WHERE c.id = v.id`,
          [ids, vecs],
        );
        done += batch.length;
        if (done % 800 < 80) {
          const rate = done / ((Date.now() - started) / 1000);
          log(`  embedded ${done}/${missing.length} (${rate.toFixed(1)} chunks/s)`);
        }
        return;
      } catch (err) {
        if (attempt <= 3 && !disabled) {
          await new Promise((r) => setTimeout(r, 1500 * attempt));
          continue;
        }
        throw err;
      }
    }
  }

  // Small worker pool with sequential batches to stay gentle on rate limits.
  let idx = 0;
  async function worker() {
    while (idx < batches.length && !disabled) {
      const batch = batches[idx++];
      await embedBatch(batch);
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  log(disabled ? 'Embeddings stopped early (gateway unavailable).' : `Embeddings done: ${done}`);
}

main().catch((err) => {
  console.error('[sync] FAILED:', err);
  process.exit(1);
});
