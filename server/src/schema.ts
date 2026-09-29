import { pgTable, serial, varchar, timestamp, integer, doublePrecision, text } from 'drizzle-orm/pg-core';

export const jobs = pgTable('jobs', {
  id: serial('id').primaryKey(),
  downloadToken: varchar('download_token', { length: 64 }).notNull().unique(),
  sessionId: varchar('session_id', { length: 255 }).notNull(),
  status: varchar('status', { length: 50 }).notNull().default('pending'), // pending, processing, completed, failed, cancelled, purged
  createdAt: timestamp('created_at').notNull().defaultNow(),
  startedAt: timestamp('started_at'),
  completedAt: timestamp('completed_at'),
  downloadedAt: timestamp('downloaded_at'),
  expiresAt: timestamp('expires_at').notNull(),
  fileCount: integer('file_count').notNull(),
  originalBytes: doublePrecision('original_bytes').notNull(),
  outputBytes: doublePrecision('output_bytes'),
  savedBytes: doublePrecision('saved_bytes'),
  compressionRatio: doublePrecision('compression_ratio'),
  processingSeconds: doublePrecision('processing_seconds'),
  errorCode: text('error_code')
});

export const files = pgTable('files', {
  id: serial('id').primaryKey(),
  jobId: integer('job_id').references(() => jobs.id).notNull(),
  path: text('path').notNull(),
  originalFilename: text('original_filename').notNull(),
  relativePath: text('relative_path'),
  category: varchar('category', { length: 50 }).notNull(),
  mimeType: varchar('mime_type', { length: 128 }).notNull(),
  size: doublePrecision('size').notNull(),
  outputSize: doublePrecision('output_size'),
  status: varchar('status', { length: 50 }).notNull().default('pending'),
});
