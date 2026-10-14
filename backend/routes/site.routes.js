import { Router } from 'express';
import * as c from '../controllers/site.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { publicFormLimiter, newsletterLimiter } from '../middleware/rateLimit.js';
import { imageUpload } from '../middleware/upload.js';
import { idParams } from '../validators/common.js';
import { paginationSchema } from '../utils/pagination.js';
import * as v from '../validators/site.validators.js';
import { STAFF } from '../utils/roles.js';

export const publicRouter = Router();
publicRouter.get('/home', c.home);
publicRouter.get('/fixtures', c.publicFixtures);

export const settingsRouter = Router();
settingsRouter.get('/', authenticate, authorize('admin'), c.getSettings);
settingsRouter.patch('/', authenticate, authorize('admin'), validate({ body: v.settingsSchema }), c.updateSettings);

export const uploadsRouter = Router();
// Staff may upload (e.g. student photos); content endpoints still restrict who can attach images.
uploadsRouter.post('/image', authenticate, authorize(...STAFF), validate({ query: v.uploadQuery }), imageUpload.single('file'), c.uploadImage);

export const newsletterRouter = Router();
newsletterRouter.post('/subscribe', newsletterLimiter, validate({ body: v.subscribeSchema }), c.subscribe);
newsletterRouter.get('/', authenticate, authorize('admin'), validate({ query: paginationSchema.extend(v.subscriberListQuery.shape) }), c.listSubscribers);

export const enquiriesRouter = Router();
enquiriesRouter.post('/', publicFormLimiter, validate({ body: v.publicEnquirySchema }), c.submitEnquiry);
enquiriesRouter.use(authenticate, authorize('admin'));
enquiriesRouter.get('/', validate({ query: paginationSchema.extend(v.enquiryListQuery.shape) }), c.listEnquiries);
enquiriesRouter.get('/:id', validate({ params: idParams }), c.getEnquiry);
enquiriesRouter.patch('/:id', validate({ params: idParams, body: v.enquiryUpdateSchema }), c.updateEnquiry);
enquiriesRouter.post('/:id/notes', validate({ params: idParams, body: v.enquiryNoteSchema }), c.addEnquiryNote);
