import 'dotenv/config';

const port = Number.parseInt(process.env.PORT ?? '3000', 10);
const poolMax = Number.parseInt(process.env.DB_POOL_MAX ?? '10', 10);
const trustProxy = process.env.TRUST_PROXY === 'true'
  ? 1
  : Number.parseInt(process.env.TRUST_PROXY ?? '0', 10);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535');
}
if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required. Copy .env.example to .env and configure it.');
}
if (!Number.isInteger(trustProxy) || trustProxy < 0) {
  throw new Error('TRUST_PROXY must be 0, a positive proxy count, or true');
}

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port,
  databaseUrl: process.env.DATABASE_URL,
  dbSsl: process.env.DB_SSL === 'true',
  dbSslRejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
  dbPoolMax: Number.isInteger(poolMax) && poolMax > 0 ? poolMax : 10,
  trustProxy
});
