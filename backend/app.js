import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import mongoose from 'mongoose';
import { config } from './config/env.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { requireCsrfHeader } from './middleware/csrf.js';
import { notFound, errorHandler } from './middleware/error.js';
import authRoutes from './routes/auth.routes.js';
import usersRoutes from './routes/users.routes.js';
import * as content from './routes/content.routes.js';
import * as site from './routes/site.routes.js';
import * as academy from './routes/academy.routes.js';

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
      credentials: true,
      allowedHeaders: ['Content-Type', 'X-Requested-With', 'Authorization'],
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
      maxAge: 600,
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: '200kb' }));
  app.use(cookieParser());
  if (!config.isTest) app.use(morgan(config.isProd ? 'combined' : 'dev'));

  app.get('/api/health', (_req, res) => {
    const db = mongoose.connection.readyState === 1 ? 'up' : 'down';
    res.status(db === 'up' ? 200 : 503).json({ success: db === 'up', data: { status: 'ok', db, time: new Date().toISOString() } });
  });

  // Locally stored uploads (STORAGE_DRIVER=local).
  app.use(config.PUBLIC_UPLOAD_BASE_URL.startsWith('/') ? config.PUBLIC_UPLOAD_BASE_URL : '/uploads', express.static(path.resolve(config.UPLOAD_DIR), { maxAge: '30d', immutable: true, index: false }));

  const api = express.Router();
  api.use(apiLimiter, requireCsrfHeader);
  api.use('/auth', authRoutes);
  api.use('/users', usersRoutes);
  api.use('/public', site.publicRouter);
  api.use('/settings', site.settingsRouter);
  api.use('/uploads', site.uploadsRouter);
  api.use('/newsletter', site.newsletterRouter);
  api.use('/enquiries', site.enquiriesRouter);
  api.use('/programs', content.programsRouter);
  api.use('/coach-profiles', content.coachProfilesRouter);
  api.use('/facilities', content.facilitiesRouter);
  api.use('/testimonials', content.testimonialsRouter);
  api.use('/gallery/categories', content.galleryCategoriesRouter);
  api.use('/gallery', content.galleryRouter);
  api.use('/events', content.eventsRouter);
  api.use('/tournaments', content.tournamentsRouter);
  api.use('/students', academy.studentsRouter);
  api.use('/coaches', academy.coachesRouter);
  api.use('/batches', academy.batchesRouter);
  api.use('/attendance', academy.attendanceRouter);
  api.use('/fees', academy.feesRouter);
  api.use('/payments', academy.paymentsRouter);
  api.use('/training', academy.trainingRouter);
  api.use('/performance', academy.performanceRouter);
  api.use('/matches', academy.matchesRouter);
  api.use('/announcements', academy.announcementsRouter);
  api.use('/notifications', academy.notificationsRouter);
  api.use('/reports', academy.reportsRouter);
  api.use('/admin', academy.adminRouter);
  app.use('/api', api);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
