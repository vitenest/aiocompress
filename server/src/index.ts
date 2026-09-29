import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { db } from './db';
import { jobs, files as filesTable } from './schema';
import { compressionQueue, connection as redisConnection } from './queue';
import { eq } from 'drizzle-orm';
import path from 'path';
import fs from 'fs';
import { runCleanup } from './cleanup';
import archiver from 'archiver';
import { adminRouter } from './admin';

const app = express();
app.use(cors());
app.use(express.json());
app.use('/api/admin', adminRouter);

const UPLOAD_DIR = path.join(__dirname, '../uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => cb(null, `${uuidv4()}-${file.originalname}`)
});
const upload = multer({ storage });

app.post('/api/jobs', upload.array('files'), async (req, res) => {
  try {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const sessionId = req.body.sessionId || uuidv4();
    const settings = JSON.parse(req.body.settings || '{}');
    const totalSize = files.reduce((acc, f) => acc + f.size, 0);
    const downloadToken = uuidv4();
    const ttlMinutes = parseInt(process.env.TEMP_FILE_TTL_MINUTES || '1440', 10);
    
    // Create job record
    const [job] = await db.insert(jobs).values({
      sessionId,
      downloadToken,
      status: 'pending',
      fileCount: files.length,
      originalBytes: totalSize,
      expiresAt: new Date(Date.now() + ttlMinutes * 60 * 1000)
    }).returning();

    // Create file records
    const fileRecords = files.map(f => ({
      jobId: job.id,
      path: f.path,
      originalFilename: f.originalname,
      category: f.mimetype.startsWith('video/') ? 'VIDEO' : 
                f.mimetype.startsWith('image/') ? 'IMAGE' : 'FILE',
      mimeType: f.mimetype,
      size: f.size,
      status: 'pending'
    }));

    await db.insert(filesTable).values(fileRecords);

    // Enqueue to BullMQ
    await compressionQueue.add('compress', {
      jobId: job.id,
      settings,
      files: files.map(f => ({
        path: f.path,
        originalname: f.originalname
      }))
    });

    res.json({ jobId: job.id, downloadToken, message: 'Job created' });
  } catch (err) {
    console.error('Job creation error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/jobs/:id', async (req, res) => {
  try {
    const jobId = parseInt(req.params.id);
    const [job] = await db.select().from(jobs).where(eq(jobs.id, jobId));
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    res.json(job);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Secure Download Endpoint
app.get('/api/jobs/download/:token', async (req, res) => {
  try {
    const { token } = req.params;
    const [job] = await db.select().from(jobs).where(eq(jobs.downloadToken, token));
    
    if (!job || job.status !== 'completed' || new Date() > job.expiresAt) {
      return res.status(404).json({ error: 'Download link invalid or expired.' });
    }

    const jobFiles = await db.select().from(filesTable).where(eq(filesTable.jobId, job.id));
    if (jobFiles.length === 0) return res.status(404).send('No files found.');

    await db.update(jobs).set({ downloadedAt: new Date() }).where(eq(jobs.id, job.id));
    runCleanup().catch(e => console.error(e));

    if (jobFiles.length === 1) {
      const f = jobFiles[0];
      const p = path.join(UPLOAD_DIR, `compressed_${f.originalFilename}`);
      if (fs.existsSync(p)) return res.download(p, `compressed_${f.originalFilename}`);
      return res.status(404).send('File missing on disk.');
    }

    res.attachment('AIOCompress_Results.zip');
    const archive = archiver('zip', { zlib: { level: 0 } });
    archive.pipe(res);
    jobFiles.forEach(f => {
      const p = path.join(UPLOAD_DIR, `compressed_${f.originalFilename}`);
      if (fs.existsSync(p)) archive.file(p, { name: f.originalFilename });
    });
    archive.finalize();

  } catch (err) {
    res.status(500).send('Internal server error');
  }
});

// Secure Delete Endpoint
app.delete('/api/jobs/:token', async (req, res) => {
  try {
    const { token } = req.params;
    const [job] = await db.select().from(jobs).where(eq(jobs.downloadToken, token));
    if (!job) return res.status(404).json({ error: 'Job not found.' });

    await db.update(jobs).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(jobs.id, job.id));
    runCleanup().catch(e => console.error(e));
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Stats Endpoint (Usage Counter)
app.get('/api/stats', async (req, res) => {
  try {
    const rawVal = await redisConnection.get('aiocompress:stats:processedFiles');
    const processedFiles = rawVal ? parseInt(rawVal, 10) : 0;
    
    // Formula requested by user: 50000 + successful_processed_files
    const displayed = 50000 + processedFiles;
    
    res.json({ displayed, processedFiles });
  } catch (err) {
    console.error('Stats fetch error:', err);
    res.json({ displayed: 50000, processedFiles: 0 }); // Fallback on error
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  
  // Run cleanup every hour
  setInterval(() => {
    runCleanup().catch(err => console.error(err));
  }, 60 * 60 * 1000);
});
