import { SiteSettings, Program, CoachPublicProfile, Testimonial, Facility, GalleryCategory, GalleryItem } from '../models/index.js';
import { ok } from '../utils/respond.js';

// Testimonials need recorded permission from the player/parent before they appear publicly.
const PUBLIC_TESTIMONIALS = { isPublished: true, consentConfirmed: true };
const GALLERY_SORT = { order: 1, createdAt: -1 };

/** One request for the site-wide content every public page uses. */
export async function home(_req, res) {
  const [settings, programs, coaches, testimonials, facilities, gallery] = await Promise.all([
    SiteSettings.findById('site').lean(),
    Program.find({ isPublished: true }).sort({ order: 1 }).lean(),
    CoachPublicProfile.find({ isPublished: true }).sort({ order: 1 }).lean(),
    Testimonial.find(PUBLIC_TESTIMONIALS).sort({ order: 1 }).lean(),
    Facility.find({ isPublished: true }).sort({ order: 1 }).lean(),
    GalleryItem.find({ isPublished: true, kind: 'image' }).sort(GALLERY_SORT).limit(8).populate('category', 'name slug').lean(),
  ]);
  ok(res, { settings: settings || {}, programs, coaches, testimonials, facilities, gallery });
}

export async function galleryItems(_req, res) {
  ok(res, await GalleryItem.find({ isPublished: true }).sort(GALLERY_SORT).limit(200).populate('category', 'name slug').lean());
}

export async function galleryCategories(_req, res) {
  ok(res, await GalleryCategory.find().sort({ order: 1, createdAt: -1 }).limit(200).lean());
}

export async function testimonials(_req, res) {
  ok(res, await Testimonial.find(PUBLIC_TESTIMONIALS).sort({ order: 1 }).limit(200).lean());
}
