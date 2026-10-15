import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown } from './helpers.js';
import { SiteSettings, Program, Testimonial, GalleryCategory, GalleryItem } from '../models/index.js';

let app;

before(async () => {
  app = await setup();
  await SiteSettings.create({ _id: 'site', contact: { phone: '+91 90000 00000' } });
  await Program.create([
    { title: 'Batting', slug: 'batting', order: 1 },
    { title: 'Hidden', slug: 'hidden', isPublished: false },
  ]);
  await Testimonial.create([
    { name: 'With consent', text: 'Great coaching', consentConfirmed: true },
    { name: 'No consent', text: 'Should never appear' },
  ]);
  const cat = await GalleryCategory.create({ name: 'Training', slug: 'training' });
  await GalleryItem.create([
    { caption: 'Shown', category: cat._id, media: { url: '/media/a.webp' } },
    { caption: 'Draft', category: cat._id, media: { url: '/media/b.webp' }, isPublished: false },
  ]);
});
after(teardown);

describe('public content', () => {
  test('health reports the database as up', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.db, 'up');
  });

  test('home returns settings and only published content', async () => {
    const res = await request(app).get('/api/public/home');
    assert.equal(res.status, 200);
    const d = res.body.data;
    assert.equal(d.settings.contact.phone, '+91 90000 00000');
    assert.deepEqual(d.programs.map((p) => p.slug), ['batting']);
    assert.deepEqual(d.testimonials.map((t) => t.name), ['With consent']);
    assert.deepEqual(d.gallery.map((g) => g.caption), ['Shown']);
    assert.equal(d.gallery[0].category.name, 'Training');
  });

  test('gallery lists published items and their categories', async () => {
    const items = await request(app).get('/api/gallery/public');
    assert.deepEqual(items.body.data.map((g) => g.caption), ['Shown']);
    const cats = await request(app).get('/api/gallery/categories/public');
    assert.deepEqual(cats.body.data.map((c) => c.slug), ['training']);
  });

  test('testimonials without consent are never public', async () => {
    const res = await request(app).get('/api/testimonials/public');
    assert.deepEqual(res.body.data.map((t) => t.name), ['With consent']);
  });
});

describe('no admin surface', () => {
  test('login, admin and form endpoints do not exist', async () => {
    for (const [method, url] of [
      ['post', '/api/auth/login'],
      ['get', '/api/users'],
      ['patch', '/api/settings'],
      ['post', '/api/enquiries'],
      ['post', '/api/newsletter/subscribe'],
      ['post', '/api/uploads/image'],
      ['get', '/api/students'],
    ]) {
      const res = await request(app)[method](url);
      assert.equal(res.status, 404, `${method.toUpperCase()} ${url}`);
    }
  });

  test('only GET is allowed cross-origin', async () => {
    const res = await request(app).options('/api/public/home').set('Origin', 'http://localhost:5173').set('Access-Control-Request-Method', 'POST');
    assert.equal(res.headers['access-control-allow-methods'], 'GET');
  });
});
