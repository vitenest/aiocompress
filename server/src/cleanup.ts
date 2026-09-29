import { db } from './db';
import { jobs, files as filesTable } from './schema';
import { lt, and, eq, or } from 'drizzle-orm';
import fs from 'fs';
import path from 'path';

export async function runCleanup() {
  console.log('[Cleanup] Starting cleanup job...');
  try {
    const now = new Date();
    
    // Find jobs that have expired natively (24 hours TTL)
    const expiredJobs = await db.select().from(jobs).where(lt(jobs.expiresAt, now));
    
    // Crash Recovery: Find abandoned jobs (pending or processing for > 2 hours)
    const abandonedThreshold = new Date(Date.now() - 2 * 60 * 60 * 1000);
    const abandonedJobs = await db.select().from(jobs)
      .where(
        and(
          lt(jobs.createdAt, abandonedThreshold),
          or(eq(jobs.status, 'pending'), eq(jobs.status, 'processing'))
        )
      );

    const jobsToPurge = [...expiredJobs, ...abandonedJobs];
    // Deduplicate in case a job is both expired and abandoned
    const uniqueJobsToPurge = Array.from(new Map(jobsToPurge.map(job => [job.id, job])).values());
    
    if (uniqueJobsToPurge.length === 0) {
      console.log('[Cleanup] No expired or abandoned jobs found.');
      return;
    }

    for (const job of uniqueJobsToPurge) {
      // Find files for this job
      const jobFiles = await db.select().from(filesTable).where(eq(filesTable.jobId, job.id));
      
      let deletedCount = 0;
      for (const file of jobFiles) {
        // Delete original
        if (fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
          deletedCount++;
        }
        
        // Delete compressed
        const compressedPath = path.join(path.dirname(file.path), `compressed_${path.basename(file.path)}`);
        if (fs.existsSync(compressedPath)) {
          fs.unlinkSync(compressedPath);
          deletedCount++;
        }
      }

      // We can also delete the job record from the database to save space, or just mark it as purged.
      // Assuming we keep the job for analytics but just delete the files.
      // We could add a 'filesPurged' boolean to the job.
      await db.update(jobs).set({ status: 'purged' }).where(eq(jobs.id, job.id));
      
      console.log(`[Cleanup] Purged job ${job.id} (${deletedCount} files deleted).`);
    }

    console.log(`[Cleanup] Finished. Purged ${expiredJobs.length} jobs.`);
  } catch (err) {
    console.error('[Cleanup] Error during cleanup:', err);
  }
}

// If run directly:
if (require.main === module) {
  runCleanup().then(() => process.exit(0));
}
