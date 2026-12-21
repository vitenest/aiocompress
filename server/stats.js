import fs from 'fs';
import path from 'path';
import { Router } from 'express';
import { fileURLToPath } from 'url';

// Files are compressed in the visitor's browser. The server only counts how many.
const STATS = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data', 'stats.json');
const MAX_FILES = 500; // most files the website accepts at once

fs.mkdirSync(path.dirname(STATS), { recursive: true });

let processedFiles = 0;
try {
  processedFiles = JSON.parse(fs.readFileSync(STATS, 'utf8')).processedFiles || 0;
} catch { /* first run */ }

export const statsRouter = Router();

statsRouter.get('/stats', (_req, res) => {
  res.json({ displayed: 50000 + processedFiles, processedFiles });
});

statsRouter.post('/stats', (req, res) => {
  const files = Number(req.body?.files);
  if (!Number.isInteger(files) || files < 1 || files > MAX_FILES) {
    return res.status(400).json({ error: 'Invalid number of files' });
  }
  processedFiles += files;
  fs.writeFile(STATS, JSON.stringify({ processedFiles }), (err) => {
    if (err) console.error('The usage counter could not be saved:', err);
  });
  res.status(204).end();
});
