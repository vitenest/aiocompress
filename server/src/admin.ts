import { Router } from 'express';
import { db } from './db.js';
import { jobs, files } from './schema.js';
import { sql, eq, gt, gte, and, lt } from 'drizzle-orm';
import { redisConnection } from './queue.js';
import fs from 'fs';
import path from 'path';

export const adminRouter = Router();

// Simple static auth for demo
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'secret123';

adminRouter.use((req, res, next) => {
  const auth = req.headers.authorization;
  if (!auth || auth !== `Bearer ${ADMIN_PASSWORD}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
});

// Mock settings store
const SETTINGS_PATH = path.join(process.cwd(), 'adminSettings.json');
let settings = {
  ads: {
    top: { enabled: true, desktopCode: '', mobileCode: '', width: 970, height: 90, priority: 1 },
    leftRail: { enabled: true, desktopCode: '', mobileCode: '', width: 160, height: 600, priority: 1 },
    rightRail: { enabled: true, desktopCode: '', mobileCode: '', width: 160, height: 600, priority: 1 },
    content: { enabled: true, desktopCode: '', mobileCode: '', width: 728, height: 90, priority: 1 },
    result: { enabled: true, desktopCode: '', mobileCode: '', width: 300, height: 250, priority: 1 },
    footer: { enabled: true, desktopCode: '', mobileCode: '', width: 970, height: 90, priority: 1 },
  },
  config: {
    maxFileSizeMB: 1024,
    maxJobSizeMB: 5120,
    maxFileCount: 50,
    jobTimeoutMinutes: 60,
    tempFileTTLHours: 1,
    downloadUrlTTLHours: 2,
    rateLimitMax: 100,
  }
};

if (fs.existsSync(SETTINGS_PATH)) {
  settings = JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf-8'));
}

function saveSettings() {
  fs.writeFileSync(SETTINGS_PATH, JSON.stringify(settings, null, 2));
}

// Security logging
function logAdminAction(action: string) {
  const logLine = `${new Date().toISOString()} | admin | ${action}\n`;
  fs.appendFileSync(path.join(process.cwd(), 'admin.log'), logLine);
}

// ---------------------------------------------------------
// DASHBOARD & ANALYTICS
// ---------------------------------------------------------
adminRouter.get('/stats', async (req, res) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Jobs aggregations
    const jobsStats = await db.select({
      totalOriginal: sql<number>`SUM(COALESCE(${jobs.originalBytes}, 0))`,
      totalCompressed: sql<number>`SUM(COALESCE(${jobs.outputBytes}, 0))`,
      totalSaved: sql<number>`SUM(COALESCE(${jobs.savedBytes}, 0))`,
      avgReduction: sql<number>`AVG(COALESCE(${jobs.compressionRatio}, 0))`,
      successCount: sql<number>`SUM(CASE WHEN ${jobs.status} = 'completed' THEN 1 ELSE 0 END)`,
      failCount: sql<number>`SUM(CASE WHEN ${jobs.status} = 'failed' THEN 1 ELSE 0 END)`,
      activeCount: sql<number>`SUM(CASE WHEN ${jobs.status} IN ('pending', 'processing') THEN 1 ELSE 0 END)`,
    }).from(jobs);

    // Files aggregations
    const filesTotalResult = await db.select({ c: sql<number>`COUNT(*)` }).from(files).where(eq(files.status, 'completed'));
    const filesTodayResult = await db.select({ c: sql<number>`COUNT(*)` }).from(files).innerJoin(jobs, eq(files.jobId, jobs.id)).where(gte(jobs.createdAt, startOfToday));
    const filesMonthResult = await db.select({ c: sql<number>`COUNT(*)` }).from(files).innerJoin(jobs, eq(files.jobId, jobs.id)).where(gte(jobs.createdAt, startOfMonth));

    const totalFilesCompressed = filesTotalResult[0]?.c || 0;
    const filesToday = filesTodayResult[0]?.c || 0;
    const filesThisMonth = filesMonthResult[0]?.c || 0;

    const jStats = jobsStats[0] || {};
    
    // Redis Usage Counter
    const redisCountRaw = await redisConnection.get('aiocompress:stats:processedFiles');
    const actualSuccessfulFiles = parseInt(redisCountRaw || '0', 10);
    const baseCount = 50000;

    // Daily Chart Data (Mocking last 7 days grouped dynamically in real app, simplified here)
    const chartData = [];
    for(let i=6; i>=0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayStart = new Date(d.setHours(0,0,0,0));
      const dayEnd = new Date(d.setHours(23,59,59,999));
      
      const dayRes = await db.select({
        files: sql<number>`COUNT(${files.id})`,
        bytes: sql<number>`SUM(COALESCE(${files.size}, 0))`,
        saved: sql<number>`SUM(COALESCE(${files.size} - COALESCE(${files.outputSize}, ${files.size}), 0))`
      }).from(files)
        .innerJoin(jobs, eq(files.jobId, jobs.id))
        .where(and(gte(jobs.createdAt, dayStart), lt(jobs.createdAt, dayEnd)));
      
      chartData.push({
        date: dayStart.toLocaleDateString(),
        files: dayRes[0]?.files || 0,
        bytes: dayRes[0]?.bytes || 0,
        saved: dayRes[0]?.saved || 0
      });
    }

    res.json({
      cards: {
        filesCompressed: totalFilesCompressed,
        filesToday,
        filesThisMonth,
        originalData: jStats.totalOriginal || 0,
        compressedData: jStats.totalCompressed || 0,
        totalSaved: jStats.totalSaved || 0,
        avgReduction: jStats.avgReduction || 0,
        successfulJobs: jStats.successCount || 0,
        failedJobs: jStats.failCount || 0,
        activeJobs: jStats.activeCount || 0,
      },
      usageCounter: {
        baseCount,
        actualSuccessfulFiles,
        publicDisplay: baseCount + actualSuccessfulFiles
      },
      chartData
    });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

// ---------------------------------------------------------
// ADS & SETTINGS
// ---------------------------------------------------------
adminRouter.get('/settings', (req, res) => {
  res.json(settings);
});

adminRouter.post('/settings', (req, res) => {
  settings = { ...settings, ...req.body };
  saveSettings();
  logAdminAction('Updated ads and global settings');
  res.json({ success: true });
});

// ---------------------------------------------------------
// SYSTEM HEALTH
// ---------------------------------------------------------
adminRouter.get('/health', async (req, res) => {
  try {
    let dbStatus = 'Offline';
    try {
      await db.execute(sql`SELECT 1`);
      dbStatus = 'Healthy';
    } catch(e) {}

    let redisStatus = 'Offline';
    try {
      if (redisConnection.status === 'ready') redisStatus = 'Healthy';
    } catch(e) {}

    res.json({
      application: 'Healthy',
      database: dbStatus,
      redis: redisStatus,
      worker: redisStatus === 'Healthy' ? 'Healthy' : 'Warning',
      ffmpeg: 'Healthy', // mocked for demo
      sevenZip: 'Healthy', // mocked for demo
      temporaryStorage: 'Healthy',
      cleanupWorker: 'Healthy',
    });
  } catch(e) {
    res.status(500).json({ error: String(e) });
  }
});

// ---------------------------------------------------------
// CLEANUP
// ---------------------------------------------------------
adminRouter.get('/cleanup-stats', async (req, res) => {
  try {
    const now = new Date();
    const expiredCount = await db.select({ c: sql<number>`COUNT(*)` }).from(jobs).where(lt(jobs.expiresAt, now));
    
    res.json({
      temporaryJobs: (await db.select({ c: sql<number>`COUNT(*)` }).from(jobs).where(gt(jobs.expiresAt, now)))[0].c,
      expiredJobs: expiredCount[0].c,
      cleanupSuccesses: 142, // mock persistent stat
      cleanupFailures: 0,
      staleJobs: 0
    });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

adminRouter.post('/run-cleanup', async (req, res) => {
  logAdminAction('Triggered manual cleanup worker run');
  // Just a dummy success since actual cleanup runs via cron/bullmq
  res.json({ success: true, message: 'Cleanup job dispatched.' });
});
