// Runs after the build: writes every page to HTML, so that search engines and AI assistants can read it without running
// JavaScript. Also writes sitemap.xml and llms.txt. All of it comes from src/routes.ts and src/data/toolPages.ts.
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const pages = path.join(dist, '.pages'); // the dot keeps them from being served twice; server/index.js sends them
const { render, routes, toolPages, SITE_URL } = await import(pathToFileURL(path.join(root, 'node_modules/.tmp/ssr/entry-server.js')).href);

const template = await fs.readFile(path.join(dist, 'index.html'), 'utf-8');
await fs.mkdir(pages, { recursive: true });

const write = async (route, name) => {
  // React puts the tags for the head first
  const [, head, body] = /^((?:<title>.*?<\/title>|<(?:meta|link)\b[^>]*>)*)(.*)$/s.exec(render(route));
  if (!head.includes('<title>')) throw new Error(`No title for ${route}`);
  const html = template.replace('</head>', () => `${head}\n  </head>`).replace('<div id="root"></div>', () => `<div id="root">${body}</div>`);
  if (!html.includes(body)) throw new Error('index.html has no empty root element');
  await fs.writeFile(path.join(pages, `${name}.html`), html);
};
for (const { path: route } of routes) await write(route, route === '/' ? 'index' : route.slice(1).replaceAll('/', '--'));
await write('/404', '404');

const indexable = routes.filter((r) => r.indexable);
await fs.writeFile(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${indexable.map((r) => `  <url><loc>${SITE_URL}${r.path}</loc></url>`).join('\n')}
</urlset>
`);

const groups = Map.groupBy ? Map.groupBy(toolPages, (p) => p.group) : toolPages.reduce((m, p) => m.set(p.group, [...(m.get(p.group) ?? []), p]), new Map());
await fs.writeFile(path.join(dist, 'llms.txt'), `# AIOCompress

> Free online file compressor for images, videos, PDFs, documents, audio, archives and folders. Files are compressed inside the visitor's browser and are never uploaded. No sign-up, no watermark, no file size limit, up to 500 files at a time.

${[...groups].map(([group, list]) => `## ${group}\n\n${list.map((p) => `- [${p.h1}](${SITE_URL}${p.path}): ${p.answer}`).join('\n')}`).join('\n\n')}

## About

- [Compression guide](${SITE_URL}/compression-guide)
- [Privacy policy](${SITE_URL}/privacy)
- [Contact](https://vitenest.com/contact)
`);
console.log(`Wrote ${routes.length + 1} pages, sitemap.xml and llms.txt`);
