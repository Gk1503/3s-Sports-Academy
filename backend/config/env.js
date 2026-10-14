import { z } from 'zod';

const bool = (def) =>
  z
    .enum(['true', 'false'])
    .default(def)
    .transform((v) => v === 'true');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  COOKIE_NAME: z.string().default('3s_session'),
  COOKIE_SECURE: bool('false'),
  COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  CLIENT_ORIGINS: z.string().default('http://localhost:5173'),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  STORAGE_DRIVER: z.enum(['local']).default('local'),
  UPLOAD_DIR: z.string().default('uploads'),
  PUBLIC_UPLOAD_BASE_URL: z.string().default('/uploads'),
  MAX_UPLOAD_MB: z.coerce.number().positive().default(8),
  // Per-IP hourly limit for public enquiry forms. Keep the default in production; raise only for local e2e runs.
  RATE_LIMIT_PUBLIC_FORMS: z.coerce.number().int().min(1).max(10000).default(10),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_SECURE: bool('false'),
  MAIL_FROM: z.string().optional(),
  ENQUIRY_NOTIFY_EMAIL: z.string().optional(),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:');
  for (const issue of parsed.error.issues) console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
  process.exit(1);
}

const env = parsed.data;

if (env.NODE_ENV === 'production') {
  // Session cookies must never travel over plain HTTP in production.
  if (!env.COOKIE_SECURE) {
    console.error('[config] COOKIE_SECURE must be true in production (serve the API over HTTPS).');
    process.exit(1);
  }
  if (env.COOKIE_SAMESITE === 'none' && !env.COOKIE_SECURE) {
    console.error('[config] COOKIE_SAMESITE=none requires COOKIE_SECURE=true.');
    process.exit(1);
  }
}

export const config = {
  ...env,
  isProd: env.NODE_ENV === 'production',
  isTest: env.NODE_ENV === 'test',
  clientOrigins: env.CLIENT_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean),
  mailEnabled: Boolean(env.SMTP_HOST && env.MAIL_FROM),
};
