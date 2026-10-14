import { z } from 'zod';

// Mirrors server-side rules so users see the same messages before submitting.
export const phoneRule = z.string().trim().regex(/^\+?[0-9][0-9\s-]{6,17}$/, 'Enter a valid phone number');
export const optionalEmail = z.union([z.literal(''), z.string().trim().email('Enter a valid email address')]).optional();
export const requiredText = (label, min = 2, max = 200) =>
  z.string().trim().min(min, `${label} must be at least ${min} characters`).max(max, `${label} is too long`);

/** Strip empty strings so optional fields are omitted from API payloads. */
export const compact = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== '' && v !== undefined && v !== null));
