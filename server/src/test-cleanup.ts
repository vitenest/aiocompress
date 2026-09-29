import { db } from './db';
import { jobs, files as filesTable } from './schema';
import { runCleanup } from './cleanup';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';

async function test() {
  console.log('--- STARTING CLEANUP VERIFICATION TEST ---');
  const UPLOAD_DIR = path.join(__dirname, '../../uploads');
  if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

  // 1. Create expired job
  const expiredToken = uuidv4();
  const [expiredJob] = await db.insert(jobs).values({
    sessionId: uuidv4(),
    downloadToken: expiredToken,
    status: 'completed',
    fileCount: 1,
    originalBytes: 100,
    expiresAt: new Date(Date.now() - 10000) // Expired 10 seconds ago
  }).returning();

  const expiredFilePath = path.join(UPLOAD_DIR, `${uuidv4()}-expired.txt`);
  fs.writeFileSync(expiredFilePath, 'expired file content');
  
  await db.insert(filesTable).values({
    jobId: expiredJob.id,
    path: expiredFilePath,
    originalFilename: 'expired.txt',
    category: 'FILE',
    mimeType: 'text/plain',
    size: 100,
    status: 'completed'
  });

  // 2. Create abandoned job
  const abandonedToken = uuidv4();
  const [abandonedJob] = await db.insert(jobs).values({
    sessionId: uuidv4(),
    downloadToken: abandonedToken,
    status: 'processing',
    fileCount: 1,
    originalBytes: 100,
    createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000), // Created 3 hours ago
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
  }).returning();

  const abandonedFilePath = path.join(UPLOAD_DIR, `${uuidv4()}-abandoned.txt`);
  fs.writeFileSync(abandonedFilePath, 'abandoned file content');
  
  await db.insert(filesTable).values({
    jobId: abandonedJob.id,
    path: abandonedFilePath,
    originalFilename: 'abandoned.txt',
    category: 'FILE',
    mimeType: 'text/plain',
    size: 100,
    status: 'processing'
  });

  // 3. Create active job (should NOT be deleted)
  const activeToken = uuidv4();
  const [activeJob] = await db.insert(jobs).values({
    sessionId: uuidv4(),
    downloadToken: activeToken,
    status: 'completed',
    fileCount: 1,
    originalBytes: 100,
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
  }).returning();

  const activeFilePath = path.join(UPLOAD_DIR, `${uuidv4()}-active.txt`);
  fs.writeFileSync(activeFilePath, 'active file content');
  
  await db.insert(filesTable).values({
    jobId: activeJob.id,
    path: activeFilePath,
    originalFilename: 'active.txt',
    category: 'FILE',
    mimeType: 'text/plain',
    size: 100,
    status: 'completed'
  });

  console.log('Running cleanup...');
  await runCleanup();

  console.log('Verifying files...');
  // The expired and abandoned files should NOT exist.
  // The active file SHOULD exist.
  if (fs.existsSync(expiredFilePath)) throw new Error('Expired file was not deleted!');
  if (fs.existsSync(abandonedFilePath)) throw new Error('Abandoned file was not deleted!');
  if (!fs.existsSync(activeFilePath)) throw new Error('Active file WAS deleted incorrectly!');

  console.log('--- TEST PASSED: Cleanup logic correctly removed abandoned and expired files while preserving active ones. ---');
}

test().catch(console.error).then(() => process.exit(0));
