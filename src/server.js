import { app } from './app.js';
import { env } from './config/env.js';
import { pool } from './db/pool.js';

let server;
let shuttingDown = false;

async function start() {
  await pool.query('SELECT 1');
  // Nginx is the public entry point; Node must not bind to a public interface.
  server = app.listen(env.port, '127.0.0.1', () => {
    console.log(`EXPIM server listening on 127.0.0.1:${env.port} (${env.nodeEnv})`);
  });
}

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`${signal} received. Shutting down gracefully...`);

  if (!server) {
    await pool.end();
    process.exit(0);
  }

  const forceExit = setTimeout(() => process.exit(1), 10_000);
  forceExit.unref();

  server.close(async () => {
    clearTimeout(forceExit);
    await pool.end();
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

start().catch(async (error) => {
  console.error('Failed to start EXPIM:', error);
  await pool.end();
  process.exit(1);
});
