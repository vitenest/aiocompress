import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// We manually list them to avoid TS compilation issues in the script
const routes = [
  '/',
  '/image-compressor', '/image-compressor/jpg', '/image-compressor/png', '/image-compressor/webp', '/image-compressor/avif',
  '/video-compressor', '/video-compressor/mp4', '/video-compressor/mov', '/video-compressor/mkv',
  '/compress-video-to-10mb', '/compress-video-to-25mb', '/compress-video-to-50mb', '/compress-video-to-100mb',
  '/pdf-compressor', '/pdf-compressor/online',
  '/audio-compressor', '/document-compressor', 
  '/archive-compressor', '/zip-compressor', '/7z-compressor', '/folder-compressor', '/compress-multiple-files',
  '/compression-guide', '/zip-vs-7z', '/jpg-vs-webp', '/webp-vs-avif', '/h264-vs-h265',
  '/privacy', '/terms', '/contact'
];

const SITE_URL = 'https://aiocompress.com';
const PUBLIC_DIR = path.join(__dirname, 'public');

// 1. Generate Sitemap
let sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;
routes.forEach(route => {
  sitemap += `  <url>\n    <loc>${SITE_URL}${route}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>${route === '/' ? '1.0' : '0.8'}</priority>\n  </url>\n`;
});
sitemap += `</urlset>`;
fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), sitemap);

// 2. Generate robots.txt
const robotsTxt = `User-agent: *
Allow: /

Disallow: /admin
Disallow: /api
Disallow: /job
Disallow: /process
Disallow: /download
Disallow: /temporary

Sitemap: ${SITE_URL}/sitemap.xml
`;
fs.writeFileSync(path.join(PUBLIC_DIR, 'robots.txt'), robotsTxt);

// 3. Generate llms.txt
const llmsTxt = `# AIOCompress

AIOCompress is an online file compression platform for reducing the size of images, videos, audio, PDFs, documents, archives and folders.

Core tools:
- Image Compressor
- Video Compressor
- PDF Compressor
- Audio Compressor
- Document Compressor
- Archive Compressor
- Folder Compressor
- Multiple File Compressor

Privacy:
Files are processed temporarily and automatically removed according to the application's cleanup policy.

Important pages:
${routes.map(r => `- ${SITE_URL}${r}`).join('\n')}
`;
fs.writeFileSync(path.join(PUBLIC_DIR, 'llms.txt'), llmsTxt);

console.log('SEO files generated successfully in public/');
