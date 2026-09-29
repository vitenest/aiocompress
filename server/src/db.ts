import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://aiocompress:12345@localhost:5432/aiocompress'
});

export const db = drizzle(pool, { schema });
