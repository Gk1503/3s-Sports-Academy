import { z } from 'zod';

export const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id');
export const idParams = z.object({ id: objectId });

export const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
  .refine((s) => !Number.isNaN(Date.parse(s)), 'Invalid date');

/** Accepts YYYY-MM-DD or a full ISO timestamp and returns a Date. */
export const dateInput = z.union([z.string().datetime({ offset: true }), isoDate]).transform((s) => new Date(s));

export const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM (24h)');

export const boolQuery = z.enum(['true', 'false']).transform((v) => v === 'true');

export const text = (max, min = 0) => z.string().trim().min(min).max(max);
export const optText = (max) => z.string().trim().max(max).optional().or(z.literal('').transform(() => undefined));

export const phone = z
  .string()
  .trim()
  .regex(/^\+?[0-9][0-9\s-]{6,17}$/, 'Enter a valid phone number');

export const email = z.string().trim().toLowerCase().email('Enter a valid email address').max(160);

const safeUrl = z
  .string()
  .max(500)
  .refine((u) => u.startsWith('/') || /^https:\/\//.test(u) || /^http:\/\/localhost(:\d+)?\//.test(u), 'URL must be relative or https');

export const imageRefInput = z
  .object({
    url: safeUrl,
    thumbUrl: safeUrl.optional(),
    key: z.string().max(200).optional(),
    provider: z.enum(['static', 'local']).optional(),
    width: z.number().int().positive().optional(),
    height: z.number().int().positive().optional(),
  })
  .nullable();

export const stringList = (max, itemMax) => z.array(z.string().trim().min(1).max(itemMax)).max(max);

/** Money input in rupees (number), converted to integer paise. */
export const rupees = z.coerce
  .number()
  .min(0)
  .max(10_000_000)
  .transform((r) => Math.round(r * 100));
