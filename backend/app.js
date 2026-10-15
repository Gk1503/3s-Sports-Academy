import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import morgan from 'morgan';
import mongoose from 'mongoose';
import { config } from './config/env.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { notFound, errorHandler } from './middleware/error.js';
import { publicRouter } from './routes/public.routes.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  if (config.TRUST_PROXY) app.set('trust proxy', config.TRUST_PROXY);

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin(origin, cb) {
        // Same-origin and server-to-server requests have no Origin header.
        if (!origin || config.clientOrigins.includes(origin)) return cb(null, true);
        cb(null, false);
      },
      methods: ['GET'],
      maxAge: 600,
    }),
  );
  app.use(compression());
  if (!config.isTest) app.use(morgan(config.isProd ? 'combined' : 'dev'));

  app.get('/api/health', (_req, res) => {
    const db = mongoose.connection.readyState === 1 ? 'up' : 'down';
    res.status(db === 'up' ? 200 : 503).json({ success: db === 'up', data: { status: 'ok', db, time: new Date().toISOString() } });
  });

  // Locally stored images referenced by site content.
  app.use(config.PUBLIC_UPLOAD_BASE_URL.startsWith('/') ? config.PUBLIC_UPLOAD_BASE_URL : '/uploads', express.static(path.resolve(config.UPLOAD_DIR), { maxAge: '30d', immutable: true, index: false }));

  app.use('/api', apiLimiter, publicRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
