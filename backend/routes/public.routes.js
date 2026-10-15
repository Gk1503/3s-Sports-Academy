import { Router } from 'express';
import * as c from '../controllers/public.controller.js';

// Read-only content for the public website. There is no login and no write endpoint.
export const publicRouter = Router();
publicRouter.get('/public/home', c.home);
publicRouter.get('/gallery/public', c.galleryItems);
publicRouter.get('/gallery/categories/public', c.galleryCategories);
publicRouter.get('/testimonials/public', c.testimonials);
