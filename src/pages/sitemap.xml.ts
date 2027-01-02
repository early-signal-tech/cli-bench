import type { APIRoute } from 'astro';
import { clis, pairs } from '../data/clis';
import { allFeatures } from '../data/features';

// /phrasebook is left out: it repeats the first phrasebook page, which is its canonical address.
const paths = [
  '/', '/compare', '/cli',
  ...clis.map((c) => `/cli/${c.id}`),
  ...pairs.map(([a, b]) => `/compare/${a.id}-vs-${b.id}`),
  ...allFeatures.map((f) => `/phrasebook/${f.id}`),
];

export const GET: APIRoute = ({ site }) => new Response(
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `<url><loc>${new URL(p, site).href}</loc></url>`).join('\n')}\n</urlset>\n`,
  { headers: { 'Content-Type': 'application/xml' } },
);
