import { z } from 'zod';
import { ALL_ROLES } from '../utils/roles.js';
import { email } from './common.js';

export const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128)
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/[0-9]/, 'Password must contain a number');

export const username = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._-]{3,40}$/, 'Username: 3-40 letters, numbers, dot, dash or underscore');

export const loginSchema = z.object({
  identifier: z.string().trim().toLowerCase().min(3).max(160),
  password: z.string().min(1).max(128),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: password,
});

export const createUserSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: email.optional(),
  username,
  role: z.enum(ALL_ROLES),
  password: password.optional(),
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  email: email.optional().nullable(),
  role: z.enum(ALL_ROLES).optional(),
  isActive: z.boolean().optional(),
});

export const userListQuery = z.object({
  role: z.enum(ALL_ROLES).optional(),
  isActive: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
});
