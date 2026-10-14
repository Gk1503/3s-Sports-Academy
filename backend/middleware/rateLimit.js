import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { config } from '../config/env.js';

const handler = (_req, res) =>
  res.status(429).json({ success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests. Please try again later.' } });

const skip = () => config.isTest;

export const apiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 1000, standardHeaders: 'draft-8', legacyHeaders: false, handler, skip });

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}:${String(req.body?.identifier ?? '').toLowerCase()}`,
  handler,
  skip,
});

export const publicFormLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: config.RATE_LIMIT_PUBLIC_FORMS, standardHeaders: 'draft-8', legacyHeaders: false, handler, skip });

export const newsletterLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: Math.max(5, Math.floor(config.RATE_LIMIT_PUBLIC_FORMS / 2)), standardHeaders: 'draft-8', legacyHeaders: false, handler, skip });
