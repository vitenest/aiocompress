import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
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
app.use(cookieParser());

const SETTINGS_PATH = path.join(__dirname, 'data', 'settings.json');
const JWT_SECRET = process.env.JWT_SECRET || 'aiocompress-secret-fallback';
const ADMIN_USER = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASS = process.env.ADMIN_PASSWORD || 'password123';

// Helper to read settings
async function getSettings() {
  try {
    const data = await fs.readFile(SETTINGS_PATH, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    return { gtmId: '', ads: {}, seo: {} };
  }
}

// Helper to write settings
async function saveSettings(settings) {
  await fs.writeFile(SETTINGS_PATH, JSON.stringify(settings, null, 2));
}

// Middleware to check admin token
function requireAdmin(req, res, next) {
  const token = req.cookies.adminToken;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  try {
    jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
}

// --- API ROUTES ---

// Login
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;
  if (username === ADMIN_USER && password === ADMIN_PASS) {
    const token = jwt.sign({ admin: true }, JWT_SECRET, { expiresIn: '24h' });
    res.cookie('adminToken', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production' });
    return res.json({ success: true });
  }
  return res.status(401).json({ error: 'Invalid credentials' });
});

// Logout
app.post('/api/admin/logout', (req, res) => {
  res.clearCookie('adminToken');
  res.json({ success: true });
});

// Verify Auth
app.get('/api/admin/me', requireAdmin, (req, res) => {
  res.json({ success: true, username: ADMIN_USER });
});

// Get Settings (Admin)
app.get('/api/admin/settings', requireAdmin, async (req, res) => {
  const settings = await getSettings();
  res.json(settings);
});

// Save Settings (Admin)
app.post('/api/admin/settings', requireAdmin, async (req, res) => {
  await saveSettings(req.body);
  res.json({ success: true });
});

// Public Settings for frontend React app (Client-side rendering support)
app.get('/api/public/settings', async (req, res) => {
  const settings = await getSettings();
  res.json(settings);
});

// Contact form: messages are appended to data/contact-messages.jsonl, one JSON object per line
app.post('/api/contact', async (req, res) => {
  const { name, email, subject, message, website } = req.body || {};
  // Honeypot filled in: a bot. Pretend it worked.
  if (website) return res.json({ success: true });
  const fields = [name, email, subject, message];
  if (!fields.every((f) => typeof f === 'string' && f.trim() && f.length <= 10000)) {
    return res.status(400).json({ error: 'Please fill in every field.' });
  }
  const entry = { receivedAt: new Date().toISOString(), name, email, subject, message };
  try {
    await fs.appendFile(path.join(__dirname, 'data', 'contact-messages.jsonl'), JSON.stringify(entry) + '\n');
    res.json({ success: true });
  } catch (err) {
    console.error('Contact message could not be saved:', err);
    res.status(500).json({ error: 'Your message could not be saved. Please try again.' });
  }
});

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

// Pages whose title and description can be changed on the admin page. src/components/SEO.tsx makes the same change.
const ADMIN_SEO = { '/': 'home', '/image-compressor': 'image', '/video-compressor': 'video' };
const escapeHtml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function applySeo(html, { title, description } = {}) {
  if (!title) return html;
  const set = (name, text) => {
    html = html.replace(new RegExp(`(<meta (?:name|property)="${name}" content=")[^"]*`), (_, start) => start + escapeHtml(text));
  };
  html = html.replace(/<title>.*?<\/title>/s, () => `<title>${escapeHtml(title)}</title>`);
  set('og:title', title);
  if (description) for (const name of ['description', 'og:description']) set(name, description);
  return html;
}

// Every page was written to HTML by scripts/prerender.js. Adds GTM, the admin's settings and the ads to it.
app.get(/(.*)/, async (req, res) => {
  try {
    // One address per page, so that search engines don't see copies
    const clean = `/${req.path.replace(/^\/+|\/+$/g, '')}`;
    const address = MOVED[clean] ?? clean;
    if (address !== req.path) return res.redirect(301, address + req.url.slice(req.path.length));

    const isAdmin = address === '/admin';
    const name = address === '/' ? 'index' : address.slice(1).replaceAll('/', '--');
    const page = /^\/[a-z0-9/-]*$/.test(address) && !address.includes('--') && address !== '/404' ? path.join(distPath, '.pages', `${name}.html`) : '';
    let html = isAdmin
      ? await fs.readFile(path.join(distPath, 'index.html'), 'utf-8')
      : page && await fs.readFile(page, 'utf-8').catch(() => '');
    if (!html) {
      res.status(404);
      html = await fs.readFile(path.join(distPath, '.pages', '404.html'), 'utf-8');
    }
    if (isAdmin) res.set('X-Robots-Tag', 'noindex');
    const settings = await getSettings();
    html = applySeo(html, settings.seo?.[ADMIN_SEO[address]]);
    // From Chrome's WebMCP origin trial. Lets AI assistants in Chrome use the actions in src/webmcp.ts.
    if (process.env.WEBMCP_ORIGIN_TRIAL_TOKEN) res.set('Origin-Trial', process.env.WEBMCP_ORIGIN_TRIAL_TOKEN);

    const activeGtmId = settings.gtmId || 'GTM-PL3LBTCW';
    const isAdminRoute = req.path.startsWith('/admin');

    // Inject GTM if configured and not on admin routes
    let injectedHead = '';
    if (activeGtmId && !isAdminRoute) {
      injectedHead += `
      <!-- Google Tag Manager injected by backend. It waits until the page is ready to use. -->
      <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
      new Date().getTime(),event:'gtm.js'});w.addEventListener('load',function(){setTimeout(function(){var f=d.getElementsByTagName(s)[0],
      j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
      'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
      },1500)})})(window,document,'script','dataLayer','${activeGtmId}');</script>
      `;
      
      const injectedBody = `
      <!-- Google Tag Manager (noscript) -->
      <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${activeGtmId}"
      height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
      `;
      html = html.replace('<body>', () => `<body>${injectedBody}`);
    }
    
    injectedHead += `
      <script>
        window.__APP_SETTINGS__ = ${JSON.stringify(settings).replace(/</g, '\\u003c')};
      </script>
    `;
    
    html = html.replace('</head>', () => `${injectedHead}</head>`);

    // Ads are managed at vitenest.com. The admin page has none, so no ad code runs next to the login.
    // Deferred, so that it starts after the page itself (see src/main.tsx).
    if (!isAdminRoute) {
      html = html.replace('</body>', () => `  <script defer src="https://vitenest.com/embed.js" data-site="vn_64ac3ec20f52fd1a369a84a6"></script>
  </body>`);
    }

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
