import pg from 'pg';
import { env } from '../config/env.js';

const { Pool } = pg;
export const pool = new Pool({
  connectionString: env.databaseUrl,
  max: env.dbPoolMax,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
  ssl: env.dbSsl
    ? { rejectUnauthorized: env.dbSslRejectUnauthorized }
    : undefined
});

pool.on('error', (error) => {
  console.error('Unexpected PostgreSQL idle client error:', error);
});
