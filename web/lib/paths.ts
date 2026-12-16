// Static-export helpers. The site can be built for a subpath (GitHub Pages
// project site: NEXT_PUBLIC_BASE_PATH=/marxistAI) or for the domain root
// (Vercel mirror / local preview: unset).

export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/$/, '');
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://wapsyed.github.io/marxistAI').replace(/\/$/, '');

/** Prefix a root-relative asset path with the configured base path. */
export function assetPath(p: string): string {
  if (!p) return BASE_PATH || '/';
  if (/^(https?:)?\/\//.test(p) || p.startsWith('mailto:') || p.startsWith('data:')) return p;
  const clean = p.startsWith('/') ? p : `/${p}`;
  return `${BASE_PATH}${clean}`;
}
