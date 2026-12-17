// Static site content — the website runs entirely on the frontend, with no backend or database.
// Edit src/data/content.js (text, programs, coaches…) and src/data/gallery.json (photos) to change content.
import * as content from './content.js';
import galleryJson from './gallery.json';

const withIds = (list, prefix) => list.map((item, i) => ({ _id: `${prefix}-${item.slug || i}`, ...item }));

const categories = withIds(galleryJson.categories, 'cat');
const bySlug = new Map(categories.map((c) => [c.slug, c]));

export const galleryCategories = categories;

export const galleryItems = galleryJson.items
  .slice()
  .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  .map((i, n) => ({
    _id: `gal-${n}`,
    caption: i.caption,
    kind: i.kind || 'image',
    order: i.order,
    category: bySlug.get(i.category) || null,
    media: { url: i.url, thumbUrl: i.thumbUrl, width: i.width, height: i.height },
  }));

export const homeData = {
  settings: content.settings,
  programs: withIds(content.programs, 'prog'),
  coaches: withIds(content.coaches, 'coach'),
  testimonials: withIds(content.testimonials, 'test'),
  facilities: withIds(content.facilities, 'fac'),
  gallery: galleryItems.filter((g) => g.kind === 'image').slice(0, 8),
};
