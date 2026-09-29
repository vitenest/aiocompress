import { Worker } from 'bullmq';
import IORedis from 'ioredis';
import { db } from './db';
import { jobs, files as filesTable } from './schema';
import { eq } from 'drizzle-orm';
import path from 'path';
import fs from 'fs';
import { processImage } from './processors/imageProcessor';
import { processVideo } from './processors/videoProcessor';
import { processPdf } from './processors/pdfProcessor';

const connection = new IORedis(process.env.REDIS_URL || 'redis://127.0.0.1:6379');

const worker = new Worker('compression', async jobData => {
  const { jobId, settings, files } = jobData.data;

  try {
    // 1. Update job to processing
    await db.update(jobs)
      .set({ status: 'processing', startedAt: new Date() })
      .where(eq(jobs.id, jobId));

    let savedBytes = 0;
    let outputBytes = 0;
    const startTime = Date.now();

    // 2. Process each file
    for (const file of files) {
      const ext = path.extname(file.originalName).toLowerCase();
      const isImage = ['.jpg', '.jpeg', '.png', '.webp', '.avif'].includes(ext);
      const isVideo = ['.mp4', '.mov', '.mkv', '.webm'].includes(ext);
      const isPdf = ext === '.pdf';
      
      const outputPath = path.join(path.dirname(file.path), `compressed_${path.basename(file.path)}`);

      try {
        if (isImage) {
          await processImage(file.path, outputPath, settings);
        } else if (isVideo) {
          await processVideo(file.path, outputPath, settings);
        } else if (isPdf) {
          await processPdf(file.path, outputPath, settings);
        } else {
          // Fallback: just copy the file if we can't compress it
          fs.copyFileSync(file.path, outputPath);
        }

        const stats = fs.statSync(outputPath);
        outputBytes += stats.size;
        
      } catch (err) {
        console.error(`Failed to process ${file.originalName}:`, err);
        throw err; // Abort job if any file fails (or handle per-file failure)
      }
    }

    // 3. Complete job
    const originalJob = (await db.select().from(jobs).where(eq(jobs.id, jobId)))[0];
    const totalOriginal = originalJob.originalBytes;
    
    await db.update(jobs)
      .set({ 
        status: 'completed', 
        completedAt: new Date(),
        outputBytes,
        savedBytes: totalOriginal - outputBytes,
        compressionRatio: ((totalOriginal - outputBytes) / totalOriginal) * 100,
        processingSeconds: (Date.now() - startTime) / 1000
      })
      .where(eq(jobs.id, jobId));

    // Increment global usage counter atomically
    await connection.incrby('aiocompress:stats:processedFiles', files.length);

  } catch (error) {
    console.error(`Job ${jobId} failed:`, error);
    await db.update(jobs)
      .set({ status: 'failed', errorCode: 'PROCESSING_ERROR' })
      .where(eq(jobs.id, jobId));
  }
}, { connection });

worker.on('completed', job => {
  console.log(`Job ${job.id} has completed!`);
});

worker.on('failed', (job, err) => {
  console.log(`Job ${job?.id} has failed with ${err.message}`);
});
