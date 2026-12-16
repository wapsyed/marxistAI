// Mirror ../skills -> ./public/skills so the site can serve public downloads
// at https://marxistai.vercel.app/skills/...
//
// Run from web/:  node scripts/sync-skills.mjs   (or: npm run sync-skills)
// The generated copy in public/skills is committed so the Vercel deployment
// (whose project root is web/) does not need the parent folder at build time.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const src = path.resolve(__dirname, '..', '..', 'skills');
const dest = path.resolve(__dirname, '..', 'public', 'skills');

if (!existsSync(src)) {
  console.error(`[sync-skills] source not found: ${src}`);
  process.exit(1);
}

rmSync(dest, { recursive: true, force: true });
mkdirSync(dest, { recursive: true });
cpSync(src, dest, { recursive: true });

function countFiles(dir) {
  let n = 0;
  let bytes = 0;
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) {
      const sub = countFiles(full);
      n += sub.n;
      bytes += sub.bytes;
    } else {
      n += 1;
      bytes += st.size;
    }
  }
  return { n, bytes };
}

const { n, bytes } = countFiles(dest);
console.log(`[sync-skills] copied ${n} files (${(bytes / 1024 / 1024).toFixed(2)} MB) -> ${dest}`);
