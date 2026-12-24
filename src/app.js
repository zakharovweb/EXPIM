import express from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyticsRouter } from './modules/analytics/analytics.routes.js';
import { pool } from './db/pool.js';
import { env } from './config/env.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(currentDir, '../public');

export const app = express();
app.disable('x-powered-by');
app.set('trust proxy', env.trustProxy);

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", 'https://cdn.jsdelivr.net'],
      styleSrc: ["'self'"],
      imgSrc: ["'self'", 'data:'],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      frameAncestors: ["'none'"]
    }
  }
}));

app.use(express.json({ limit: '32kb' }));

app.use('/api', rateLimit({
  windowMs: 60_000,
  limit: 120,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, error: 'Слишком много запросов. Попробуйте позже.' }
}));

app.get('/api/health', async (req, res, next) => {
  try {
    await pool.query('SELECT 1');
    res.json({
      success: true,
      data: { status: 'ok', database: 'connected', timestamp: new Date().toISOString() }
    });
  } catch (error) {
    next(error);
  }
});

app.use('/api/analytics', analyticsRouter);
app.use(express.static(publicDir, {
  index: 'index.html',
  etag: true,
  maxAge: env.nodeEnv === 'production' ? '1h' : 0
}));

app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ success: false, error: 'API endpoint not found.' });
  }
  return res.status(404).send('Страница не найдена.');
});

app.use((error, req, res, next) => {
  console.error('Request failed:', {
    method: req.method,
    path: req.path,
    message: error.message
  });

  if (res.headersSent) return next(error);

  const validationError = [
    'Даты',
    'Начало периода',
    'Максимальный период',
    'Неизвестный маркетплейс'
  ].some((prefix) => error.message?.startsWith(prefix));

  return res.status(validationError ? 400 : 500).json({
    success: false,
    error: validationError
      ? error.message
      : 'Внутренняя ошибка сервера. Попробуйте позже.'
  });
});
