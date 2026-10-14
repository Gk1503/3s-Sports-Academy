import { z } from 'zod';
import { imageRefInput, optText, email, phone, isoDate, objectId, text, boolQuery } from './common.js';
import { ENQUIRY_STATUSES, ENQUIRY_TYPES } from '../models/Enquiry.js';

// Site-relative path or https URL (for self-hosted or CDN media).
const mediaPath = z
  .string()
  .trim()
  .max(500)
  .refine((u) => (u.startsWith('/') && !u.startsWith('//')) || u.startsWith('https://'), 'Use a site path (/media/...) or an https URL')
  .optional()
  .or(z.literal('').transform(() => undefined));

const httpsUrl = z.string().trim().url().refine((u) => u.startsWith('https://'), 'Must be an https URL').max(500);
const optUrl = httpsUrl.optional().or(z.literal('').transform(() => undefined));

export const settingsSchema = z
  .object({
    academyName: optText(120),
    tagline: optText(200),
    hero: z
      .object({
        title: optText(140),
        subtitle: optText(400),
        image: imageRefInput.optional(),
        video: z.object({ desktopUrl: mediaPath, mobileUrl: mediaPath, posterUrl: mediaPath, mobilePosterUrl: mediaPath }).partial(),
      })
      .partial(),
    about: z.object({ intro: optText(3000), vision: optText(1000), mission: optText(1000), philosophy: optText(2000), methodology: optText(2000) }).partial(),
    mentor: z.object({ name: optText(100), designation: optText(100), message: optText(1500), photo: imageRefInput.optional() }).partial(),
    contact: z
      .object({
        phone: phone.optional().or(z.literal('')),
        email: email.optional().or(z.literal('')),
        whatsapp: phone.optional().or(z.literal('')),
        address: optText(300),
        mapEmbedUrl: optUrl.refine((u) => !u || u.startsWith('https://www.google.com/maps/embed'), 'Must be a Google Maps embed URL'),
        mapLabel: optText(120),
      })
      .partial(),
    social: z.object({ instagram: optUrl, youtube: optUrl, facebook: optUrl }).partial(),
    stats: z.array(z.object({ label: text(40, 1), value: text(20, 1) })).max(6),
    trainingLevels: z.array(z.object({ title: text(60, 1), description: text(300, 1) })).max(6),
    footerCredit: optText(120),
  })
  .partial();

// Public forms include a hidden "website" honeypot field that must stay empty.
const honeypot = z.string().max(0, 'Spam detected').optional();

export const contactEnquirySchema = z.object({
  type: z.literal('contact'),
  name: text(120, 2),
  phone,
  email: email.optional(),
  subject: text(160, 2),
  message: text(2000, 10),
  website: honeypot,
});

export const registrationEnquirySchema = z.object({
  type: z.literal('registration'),
  studentName: text(120, 2),
  dateOfBirth: isoDate.refine((d) => {
    const age = (Date.now() - Date.parse(d)) / (365.25 * 86400000);
    return age >= 3 && age <= 60;
  }, 'Please enter a valid date of birth'),
  guardianName: optText(120),
  phone,
  email: email.optional(),
  program: objectId.optional(),
  experience: optText(500),
  preferredBatch: optText(80),
  message: optText(2000),
  website: honeypot,
});

export const programEnquirySchema = z.object({
  type: z.enum(['program', 'event']),
  name: text(120, 2),
  phone,
  email: email.optional(),
  program: objectId.optional(),
  event: objectId.optional(),
  message: optText(2000),
  website: honeypot,
});

export const publicEnquirySchema = z.discriminatedUnion('type', [contactEnquirySchema, registrationEnquirySchema, programEnquirySchema]);

export const enquiryListQuery = z.object({
  status: z.enum(ENQUIRY_STATUSES).optional(),
  type: z.enum(ENQUIRY_TYPES).optional(),
  from: isoDate.optional(),
  to: isoDate.optional(),
  format: z.enum(['json', 'csv']).optional(),
});

export const enquiryUpdateSchema = z.object({
  status: z.enum(ENQUIRY_STATUSES).optional(),
  assignedTo: objectId.nullable().optional(),
});

export const enquiryNoteSchema = z.object({ text: text(1000, 1) });

export const subscribeSchema = z.object({ email, website: honeypot });
export const subscriberListQuery = z.object({ status: z.enum(['subscribed', 'unsubscribed']).optional(), format: z.enum(['json', 'csv']).optional() });

export const uploadQuery = z.object({
  folder: z.enum(['gallery', 'programs', 'coaches', 'facilities', 'events', 'students', 'site']).default('site'),
});

export const publishedFlag = boolQuery;
