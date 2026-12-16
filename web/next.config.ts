import type { NextConfig } from 'next';

// NEXT_PUBLIC_BASE_PATH=/marxistAI for the GitHub Pages project site;
// unset for the Vercel mirror (domain root) and local preview.
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/$/, '');

const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,
  basePath: basePath || undefined,
  images: { unoptimized: true },
  poweredByHeader: false,
};

export default nextConfig;
