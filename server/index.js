import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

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

// --- STATIC SERVING & HTML INJECTION ---
// In production, we serve the built Vite files from /dist
const distPath = path.join(__dirname, '..', 'dist');

// Middleware to serve static files normally, but intercept index.html for injection
app.use(express.static(distPath, { index: false }));

// Fallback all routes to index.html to support React Router SPA, and inject GTM/Meta
app.get(/(.*)/, async (req, res) => {
  try {
    let html = await fs.readFile(path.join(distPath, 'index.html'), 'utf-8');
    const settings = await getSettings();

    const activeGtmId = settings.gtmId || 'GTM-PL3LBTCW';
    const isAdminRoute = req.path.startsWith('/admin');

    // Inject GTM if configured and not on admin routes
    let injectedHead = '';
    if (activeGtmId && !isAdminRoute) {
      injectedHead += `
      <!-- Google Tag Manager injected by backend -->
      <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
      new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
      j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
      'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
      })(window,document,'script','dataLayer','${activeGtmId}');</script>
      `;
      
      const injectedBody = `
      <!-- Google Tag Manager (noscript) -->
      <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${activeGtmId}"
      height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
      `;
      html = html.replace('<body>', `<body>${injectedBody}`);
    }
    
    injectedHead += `
      <script>
        window.__APP_SETTINGS__ = ${JSON.stringify(settings)};
      </script>
    `;
    
    html = html.replace('</head>', `${injectedHead}</head>`);

    res.send(html);
  } catch (err) {
    // If running in dev mode, dist/index.html might not exist. Just send a basic response or proxy to Vite
    res.status(500).send('Frontend build not found. Run "npm run build" first.');
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Production server running on port ${PORT}`);
});
