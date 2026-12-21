import express from 'express';
import cors from 'cors';
import fs from 'fs/promises';
import path from 'path';
import { gzipSync } from 'zlib';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { statsRouter } from './stats.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

// Google Tag Manager: set GTM_ID (such as GTM-ABC1234) in the environment of the server. Without it there is none.
const GTM_ID = process.env.GTM_ID?.trim().toUpperCase() ?? '';
if (GTM_ID && !/^GTM-[A-Z0-9]+$/.test(GTM_ID)) {
  console.error(`GTM_ID "${GTM_ID}" is not a Google Tag Manager ID, which looks like GTM-ABC1234. Tag Manager stays off.`);
}
const gtmId = /^GTM-[A-Z0-9]+$/.test(GTM_ID) ? GTM_ID : '';

// Site key of this website in the ViteNest ad manager
const VITENEST_KEY = /^vn_[a-f0-9]+$/.test(process.env.VITENEST_KEY?.trim() ?? '') ? process.env.VITENEST_KEY.trim() : 'vn_64ac3ec20f52fd1a369a84a6';

// The servers the ad codes load from. Browsers connect to them while the page loads, so ads appear sooner.
let adOrigins = [];
let adScripts = [];
let adOriginsAt = 0;
function refreshAdOrigins() {
  if (Date.now() - adOriginsAt < 5 * 60_000) return;
  adOriginsAt = Date.now();
  fetch(`https://vitenest.com/embed/${VITENEST_KEY}`, { headers: { Origin: 'https://aiocompress.com' }, signal: AbortSignal.timeout(5000) })
    .then((res) => res.json())
    .then((data) => {
      const found = new Set();
      const files = new Set();
      for (const slot of data.slots ?? []) {
        for (const ad of slot.ads ?? []) {
          for (const [, src] of String(ad.code ?? '').matchAll(/src=["']?((?:https?:)?\/\/[^"'\s>]+)/gi)) {
            try {
              const url = new URL(src.startsWith('//') ? `https:${src}` : src);
              found.add(url.origin);
              if (/^[\w./%~-]*\.js$|^\/\d+\/\w+$/.test(url.pathname)) files.add(url.href);
            } catch { /* not an address */ }
          }
        }
      }
      adOrigins = [...found].slice(0, 4);
      adScripts = [...files].slice(0, 6);
    })
    .catch(() => { /* ads still load, only a little later */ });
}

const escapeAttr = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// Usage counter
app.use('/api', statsRouter);

// Unknown API routes answer with JSON instead of the website's HTML
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// --- STATIC SERVING & HTML INJECTION ---
// In production, we serve the built Vite files from /dist
const distPath = path.join(__dirname, '..', 'dist');

// Middleware to serve static files normally, but intercept index.html for injection
// Built files have a fingerprint in their name, so browsers may keep them for good.
// `npm run build` stores gzipped copies of them; the compression engines are large.
const ASSET_TYPES = { '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.wasm': 'application/wasm' };
const assetOptions = { index: false, immutable: true, maxAge: '1y' };
const gzippedAssets = express.static(path.join(distPath, 'assets'), {
  ...assetOptions,
  setHeaders: (res, file) => {
    res.setHeader('Content-Type', ASSET_TYPES[path.extname(file.slice(0, -3))]);
    res.setHeader('Content-Encoding', 'gzip');
  },
});
app.use('/assets', (req, res, next) => {
  if (!ASSET_TYPES[path.extname(req.path)]) return next();
  res.vary('Accept-Encoding');
  if (!req.acceptsEncodings('gzip')) return next();
  const original = req.url;
  req.url = `${req.path}.gz`;
  gzippedAssets(req, res, (err) => {
    req.url = original;
    next(err);
  });
});
app.use('/assets', express.static(path.join(distPath, 'assets'), assetOptions));
app.use('/assets', (req, res) => res.status(404).end());
app.use(express.static(distPath, { index: false, redirect: false }));

// Pages that were merged into another one
const MOVED = { '/pdf-compressor/online': '/pdf-compressor' };

// Every page was written to HTML by scripts/prerender.js. Adds Google Tag Manager and the ads to it.
app.get(/(.*)/, async (req, res) => {
  try {
    // One address per page, so that search engines don't see copies
    const clean = `/${req.path.replace(/^\/+|\/+$/g, '')}`;
    const address = MOVED[clean] ?? clean;
    if (address !== req.path) return res.redirect(301, address + req.url.slice(req.path.length));
    // Messages go through the contact page of ViteNest
    if (address === '/contact') return res.redirect(301, 'https://vitenest.com/contact');

    const name = address === '/' ? 'index' : address.slice(1).replaceAll('/', '--');
    const page = /^\/[a-z0-9/-]*$/.test(address) && !address.includes('--') && address !== '/404' ? path.join(distPath, '.pages', `${name}.html`) : '';
    let html = page && await fs.readFile(page, 'utf-8').catch(() => '');
    if (!html) {
      res.status(404);
      html = await fs.readFile(path.join(distPath, '.pages', '404.html'), 'utf-8');
    }
    // From Chrome's WebMCP origin trial. Lets AI assistants in Chrome use the actions in src/webmcp.ts.
    if (process.env.WEBMCP_ORIGIN_TRIAL_TOKEN) res.set('Origin-Trial', process.env.WEBMCP_ORIGIN_TRIAL_TOKEN);

    // It waits until the page is ready to use, so that visitors don't wait for it
    if (gtmId) {
      html = html.replace('</head>', () => `  <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
      new Date().getTime(),event:'gtm.js'});w.addEventListener('load',function(){setTimeout(function(){var f=d.getElementsByTagName(s)[0],
      j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
      'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
      },1500)})})(window,document,'script','dataLayer','${gtmId}');</script>
  </head>`);
      html = html.replace('<body>', () => `<body>
    <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${gtmId}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>`);
    }

    // The ad script and the list of ads are fetched while the page loads, so that they are ready when the page is
    refreshAdOrigins();
    const embed = `https://vitenest.com/embed/${VITENEST_KEY}`;
    html = html.replace('</head>', () => `  <link rel="preconnect" href="https://vitenest.com" crossorigin />
    <link rel="preload" href="https://vitenest.com/embed.js" as="script" />
    <link rel="preload" href="${embed}" as="fetch" crossorigin />
${adOrigins.map((origin) => `    <link rel="preconnect" href="${origin}" />\n`).join('')}${adScripts.map((src) => `    <link rel="prefetch" href="${escapeAttr(src)}" as="script" />\n`).join('')}  </head>`);

    // Ads are managed at vitenest.com. Deferred, so that it starts after the page itself (see src/main.tsx).
    html = html.replace('</body>', () => `  <script defer src="https://vitenest.com/embed.js" data-site="${VITENEST_KEY}"></script>
  </body>`);

    res.type('html').vary('Accept-Encoding');
    if (!req.acceptsEncodings('gzip')) return res.send(html);
    res.set('Content-Encoding', 'gzip').send(gzipSync(html));
  } catch (err) {
    // If running in dev mode, dist/index.html might not exist. Just send a basic response or proxy to Vite
    res.status(500).send('Frontend build not found. Run "npm run build" first.');
  }
});

const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, (err) => {
  if (err) {
    console.error(err.code === 'EADDRINUSE'
      ? `Port ${PORT} is already used by another program. Set the PORT environment variable to a free port, such as 3100.`
      : err);
    process.exit(1);
  }
  console.log(`Production server running on port ${PORT}`);
});

// Node stops uploads that take over 5 minutes by default, which breaks large files
server.requestTimeout = 0;
