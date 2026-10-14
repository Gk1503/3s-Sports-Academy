import { z } from 'zod';
import { boolQuery, dateInput, imageRefInput, objectId, optText, stringList, text } from './common.js';
import { EVENT_TYPES } from '../models/content.js';

const order = z.coerce.number().int().min(0).max(10000).optional();
const published = z.boolean().optional();

export const programSchema = z.object({
  title: text(80, 2),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]+$/).max(80).optional(),
  summary: optText(300),
  description: optText(3000),
  objectives: stringList(15, 200).optional(),
  skills: stringList(20, 80).optional(),
  level: optText(80),
  image: imageRefInput.optional(),
  order,
  isPublished: published,
});

export const coachPublicSchema = z.object({
  name: text(100, 2),
  designation: optText(80),
  specialization: optText(120),
  bio: optText(2000),
  experience: optText(60),
  qualifications: stringList(15, 160).optional(),
  photo: imageRefInput.optional(),
  isHeadCoach: z.boolean().optional(),
  order,
  isPublished: published,
});

export const facilitySchema = z.object({
  title: text(100, 2),
  description: optText(1000),
  image: imageRefInput.optional(),
  order,
  isPublished: published,
});

export const testimonialSchema = z.object({
  name: text(100, 2),
  text: text(600, 5),
  rating: z.coerce.number().int().min(1).max(5),
  roleLabel: optText(60),
  consentConfirmed: z.boolean().optional(),
  order,
  isPublished: published,
});

export const galleryCategorySchema = z.object({
  name: text(60, 2),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]+$/).max(60).optional(),
  order,
});

export const galleryItemSchema = z.object({
  caption: optText(200),
  category: objectId,
  kind: z.enum(['image', 'video']).optional(),
  media: imageRefInput.refine(Boolean, 'Media is required'),
  order,
  isPublished: published,
});
export const galleryListQuery = z.object({ category: objectId.optional(), isPublished: boolQuery.optional() });

export const eventSchema = z.object({
  title: text(120, 3),
  type: z.enum(EVENT_TYPES).optional(),
  description: optText(3000),
  startDate: dateInput,
  endDate: dateInput.optional().nullable(),
  venue: optText(160),
  image: imageRefInput.optional(),
  registrationOpen: z.boolean().optional(),
  isPublished: published,
});
export const eventListQuery = z.object({ type: z.enum(EVENT_TYPES).optional(), isPublished: boolQuery.optional(), when: z.enum(['upcoming', 'past']).optional() });

export const tournamentSchema = z.object({
  name: text(120, 3),
  organizer: optText(120),
  startDate: dateInput,
  endDate: dateInput.optional().nullable(),
  venue: optText(160),
  description: optText(2000),
  status: z.enum(['upcoming', 'ongoing', 'completed', 'cancelled']).optional(),
  result: optText(300),
  isPublished: published,
});
