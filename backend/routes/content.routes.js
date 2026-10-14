import { createCrud } from '../controllers/crudFactory.js';
import { crudRouter } from './crudRouter.js';
import { Program, CoachPublicProfile, Facility, Testimonial, GalleryCategory, GalleryItem, Event, Tournament } from '../models/index.js';
import * as v from '../validators/content.validators.js';
import { slugify } from '../utils/slugify.js';
import { ROLES, STAFF } from '../utils/roles.js';
import { todayUTC } from '../utils/dates.js';
import { z } from 'zod';
import { objectId } from '../validators/common.js';

const withSlug = (field) => (data) => ({ ...data, slug: data.slug || slugify(data[field]) });

export const programsRouter = crudRouter({
  crud: createCrud({ model: Program, entity: 'Program', searchFields: ['title', 'summary'], beforeCreate: withSlug('title') }),
  createSchema: v.programSchema,
  readRoles: STAFF,
});

export const coachProfilesRouter = crudRouter({
  crud: createCrud({ model: CoachPublicProfile, entity: 'CoachPublicProfile', searchFields: ['name', 'designation'], imageFields: ['photo'] }),
  createSchema: v.coachPublicSchema,
});

export const facilitiesRouter = crudRouter({
  crud: createCrud({ model: Facility, entity: 'Facility', searchFields: ['title'] }),
  createSchema: v.facilitySchema,
});

export const testimonialsRouter = crudRouter({
  crud: createCrud({ model: Testimonial, entity: 'Testimonial', searchFields: ['name', 'text'], imageFields: [], publicFilter: { isPublished: true, consentConfirmed: true } }),
  createSchema: v.testimonialSchema,
});

export const galleryCategoriesRouter = crudRouter({
  crud: createCrud({ model: GalleryCategory, entity: 'GalleryCategory', searchFields: ['name'], imageFields: [], publicFilter: {}, beforeCreate: withSlug('name') }),
  createSchema: v.galleryCategorySchema,
});

export const galleryRouter = crudRouter({
  crud: createCrud({
    model: GalleryItem,
    entity: 'GalleryItem',
    searchFields: ['caption'],
    imageFields: ['media'],
    populate: { path: 'category', select: 'name slug' },
    defaultSort: { order: 1, createdAt: -1 },
    buildFilter: ({ category, isPublished }) => ({
      ...(category && { category }),
      ...(isPublished !== undefined && { isPublished }),
    }),
  }),
  createSchema: v.galleryItemSchema,
  listQuery: v.galleryListQuery,
  publicQuery: z.object({ category: objectId.optional() }),
});

export const eventsRouter = crudRouter({
  crud: createCrud({
    model: Event,
    entity: 'Event',
    searchFields: ['title', 'venue'],
    sortFields: ['startDate', 'createdAt', 'title'],
    defaultSort: { startDate: 1 },
    buildFilter: ({ type, isPublished, when }) => ({
      ...(type && { type }),
      ...(isPublished !== undefined && { isPublished }),
      ...(when === 'upcoming' && { startDate: { $gte: todayUTC() } }),
      ...(when === 'past' && { startDate: { $lt: todayUTC() } }),
    }),
    beforeCreate: (data, req) => ({ ...data, createdBy: req.user._id }),
  }),
  createSchema: v.eventSchema,
  listQuery: v.eventListQuery,
  readRoles: STAFF,
  writeRoles: [ROLES.ADMIN],
  publicQuery: z.object({ when: z.enum(['upcoming', 'past']).optional() }),
});

export const tournamentsRouter = crudRouter({
  crud: createCrud({
    model: Tournament,
    entity: 'Tournament',
    searchFields: ['name', 'venue', 'organizer'],
    sortFields: ['startDate', 'createdAt', 'name'],
    defaultSort: { startDate: -1 },
    imageFields: [],
  }),
  createSchema: v.tournamentSchema,
  readRoles: STAFF,
});
