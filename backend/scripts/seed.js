/**
 * Seeds website content recovered from the original site (idempotent: existing records are left untouched).
 *   npm run seed            -> website content (safe for production first run)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDB, disconnectDB } from '../config/db.js';
import { SiteSettings, Program, CoachPublicProfile, Testimonial, Facility, GalleryCategory, GalleryItem } from '../models/index.js';
import * as content from './seed-data/content.js';

const here = path.dirname(fileURLToPath(import.meta.url));

async function upsertMany(model, docs, key) {
  let inserted = 0;
  for (const doc of docs) {
    const r = await model.updateOne({ [key]: doc[key] }, { $setOnInsert: doc }, { upsert: true });
    inserted += r.upsertedCount;
  }
  console.log(`  ${model.modelName}: ${inserted} inserted, ${docs.length - inserted} already present`);
}

async function main() {
  await connectDB();
  console.log('Seeding website content (SEED DATA from the original site)…');
  const s = await SiteSettings.updateOne({ _id: 'site' }, { $setOnInsert: content.settings }, { upsert: true });
  console.log(`  SiteSettings: ${s.upsertedCount ? 'created' : 'already present'}`);
  await upsertMany(Program, content.programs, 'slug');
  await upsertMany(CoachPublicProfile, content.coaches, 'name');
  await upsertMany(Testimonial, content.testimonials, 'name');
  await upsertMany(Facility, content.facilities, 'title');

  const gallery = JSON.parse(fs.readFileSync(path.join(here, 'seed-data/gallery.json'), 'utf8'));
  await upsertMany(GalleryCategory, gallery.categories, 'slug');
  const cats = new Map((await GalleryCategory.find().lean()).map((c) => [c.slug, c._id]));
  if ((await GalleryItem.estimatedDocumentCount()) === 0) {
    await GalleryItem.insertMany(
      gallery.items.map((i) => ({
        caption: i.caption, kind: i.kind, order: i.order, category: cats.get(i.category),
        media: { url: i.url, thumbUrl: i.thumbUrl, provider: 'static', width: i.width, height: i.height },
      })),
    );
    console.log(`  GalleryItem: ${gallery.items.length} inserted`);
  } else {
    console.log('  GalleryItem: already present');
  }

  await disconnectDB();
  console.log('Done.');
}

main().catch(async (err) => {
  console.error(err);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
