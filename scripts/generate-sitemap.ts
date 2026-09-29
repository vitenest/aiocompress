import fs from 'fs';
import path from 'path';
import { routes, SITE_URL } from '../src/routes.js';

const SITEMAP_PATH = path.resolve(process.cwd(), 'public', 'sitemap.xml');

function generateSitemap() {
  const urls = routes
    .filter(r => r.indexable)
    .map(r => `  <url>\n    <loc>${SITE_URL}${r.path}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>${r.path === '/' ? '1.0' : '0.8'}</priority>\n  </url>`)
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`;

  fs.writeFileSync(SITEMAP_PATH, xml);
  console.log('Sitemap generated at', SITEMAP_PATH);
}

generateSitemap();
