import rateLimit from 'express-rate-limit';
import { config } from '../config/env.js';

const handler = (_req, res) =>
  res.status(429).json({ success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests. Please try again later.' } });

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.RATE_LIMIT_API,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler,
  skip: () => config.isTest,
});
