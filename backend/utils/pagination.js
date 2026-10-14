import { z } from 'zod';

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.string().max(40).optional(),
  q: z.string().trim().max(100).optional(),
});

/** Build a Mongo sort object from "field" / "-field", limited to an allow-list. */
export function buildSort(sort, allowed, fallback = { createdAt: -1 }) {
  if (!sort) return fallback;
  const desc = sort.startsWith('-');
  const field = desc ? sort.slice(1) : sort;
  if (!allowed.includes(field)) return fallback;
  return { [field]: desc ? -1 : 1, _id: 1 };
}

export async function paginate(model, filter, { page, limit, sort, populate, select, lean = true }) {
  let query = model.find(filter).sort(sort).skip((page - 1) * limit).limit(limit);
  if (populate) query = query.populate(populate);
  if (select) query = query.select(select);
  if (lean) query = query.lean({ virtuals: true });
  const [items, total] = await Promise.all([query, model.countDocuments(filter)]);
  return { items, meta: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } };
}

/** Escape user input before using it in a RegExp. */
export const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const searchRegex = (q) => new RegExp(escapeRegex(q), 'i');
