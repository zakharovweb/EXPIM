import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from './pool.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));

async function seed() {
  const sql = await fs.readFile(
    path.join(currentDir, 'seeds', '001_demo_data.sql'),
    'utf8'
  );
  try {
    await pool.query(sql);
    console.log('Demo data is ready.');
  } finally {
    await pool.end();
  }
}

seed().catch((error) => {
  console.error('Database seeding failed:', error);
  process.exitCode = 1;
});
