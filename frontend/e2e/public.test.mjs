import { test, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { BASE, newPage, closeBrowser, visible, stamp } from './helpers.mjs';

after(closeBrowser);

describe('homepage', () => {
  test('hero renders, desktop video loads and plays, no page errors', async () => {
    const p = await newPage({ width: 1440 });
    await p.goto(BASE + '/', { waitUntil: 'networkidle' });
    assert.match(await p.locator('h1').innerText(), /BUILD YOUR GAME/i);
    assert.equal(await p.locator('.hero-media img').count(), 1, 'poster image present');
    await p.waitForFunction(() => document.querySelector('.hero-media video.is-playing'), null, { timeout: 15000 });
    assert.match(await p.locator('.hero-media video').getAttribute('src'), /hero-desktop\.mp4$/);
    // pause control works
    await p.getByRole('button', { name: /Pause background video/i }).click();
    assert.equal(await p.locator('.hero-media video').evaluate((v) => v.paused), true);
    assert.deepEqual(p.errors, []);
    await p.context().close();
  });

  test('mobile gets the mobile video; reduced motion gets poster only and fully drawn art', async () => {
    const m = await newPage({ width: 390, height: 844 });
    await m.goto(BASE + '/', { waitUntil: 'networkidle' });
    await m.waitForSelector('.hero-media video', { timeout: 10000 });
    assert.match(await m.locator('.hero-media video').getAttribute('src'), /hero-mobile\.mp4$/);
    await m.context().close();

    const r = await newPage({ width: 1280, reducedMotion: 'reduce' });
    await r.goto(BASE + '/', { waitUntil: 'networkidle' });
    await r.waitForTimeout(2000);
    assert.equal(await r.locator('.hero-media video').count(), 0, 'no video for reduced motion');
    await r.locator('.join-band').scrollIntoViewIfNeeded();
    await r.waitForSelector('.join-band .ill svg', { timeout: 8000 });
    assert.equal(await r.locator('.ill--draw').count(), 0, 'no draw animation for reduced motion');
    await r.context().close();
  });

  test('CTAs, programs, coaches and contact links use real data and routes', async () => {
    const p = await newPage();
    await p.goto(BASE + '/', { waitUntil: 'networkidle' });
    for (const t of ['Batting Mastery', 'Bowling Accuracy', 'Fielding Focus', 'Fitness & Conditioning']) {
      assert.ok(await visible(p.locator('.program-tile h3', { hasText: t })), t);
    }
    for (const n of ['Sachin Suryavanshi', 'Mahesh Bharambe', 'Siddhesh Darde', 'Rahul Bhagat', 'Sudarshan Bansode']) {
      assert.ok((await p.getByText(n).count()) > 0, n);
    }
    assert.equal(await p.locator('a[href="tel:+919702606869"]').count() > 0, true);
    assert.equal(await p.locator('a[href="mailto:info@3sportsacademy.com"]').count() > 0, true);
    await p.getByRole('link', { name: 'Explore our programs' }).click();
    await p.waitForTimeout(800);
    assert.ok(await p.locator('#programs').evaluate((el) => el.getBoundingClientRect().top < window.innerHeight));
    await p.locator('.home-hero .home-hero__actions').getByRole('link', { name: /Join the Academy/ }).click();
    await p.waitForURL('**/join');
    await p.context().close();
  });

  test('testimonials without confirmed consent are not shown', async () => {
    const p = await newPage();
    await p.goto(BASE + '/', { waitUntil: 'networkidle' });
    const res = await p.evaluate(() => fetch('/api/testimonials/public').then((r) => r.json()));
    const shown = await p.locator('.testimonial').count();
    assert.equal(shown, res.data.length);
    await p.context().close();
  });
});

describe('navigation', () => {
  test('mobile drawer opens, closes with Escape and navigates', async () => {
    const p = await newPage({ width: 390, height: 844 });
    await p.goto(BASE + '/', { waitUntil: 'networkidle' });
    await p.getByRole('button', { name: 'Open menu' }).click();
    assert.ok(await visible(p.locator('#mobile-menu')));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(400);
    assert.equal(await p.locator('#mobile-menu').count(), 0);
    await p.getByRole('button', { name: 'Open menu' }).click();
    await p.locator('#mobile-menu').getByRole('link', { name: 'Coaches' }).click();
    await p.waitForURL('**/coaches');
    await p.context().close();
  });

  test('every footer link resolves to a real page', async () => {
    const p = await newPage();
    await p.goto(BASE + '/', { waitUntil: 'networkidle' });
    const hrefs = [...new Set(await p.locator('footer a[href^="/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href'))))];
    assert.ok(hrefs.length >= 10);
    for (const h of hrefs) {
      await p.goto(BASE + h, { waitUntil: 'networkidle' });
      assert.equal(await p.getByText('Page not found').count(), 0, `${h} is a 404`);
    }
    await p.context().close();
  });

  test('unknown routes show the 404 page; portal requires login', async () => {
    const p = await newPage();
    await p.goto(BASE + '/does-not-exist', { waitUntil: 'networkidle' });
    assert.ok(await visible(p.getByRole('heading', { name: /Page not found/i })));
    await p.goto(BASE + '/portal/students');
    await p.waitForURL('**/login', { timeout: 8000 });
    await p.context().close();
  });
});

describe('gallery', () => {
  test('lightbox opens, navigates with the keyboard and closes', async () => {
    const p = await newPage();
    await p.goto(BASE + '/gallery', { waitUntil: 'networkidle' });
    await p.locator('.gallery-item').first().click();
    assert.ok(await visible(p.getByRole('dialog', { name: 'Image viewer' })));
    await p.keyboard.press('ArrowRight');
    assert.match(await p.locator('.lightbox__count').innerText(), /^2 \//);
    await p.keyboard.press('Escape');
    assert.equal(await p.getByRole('dialog', { name: 'Image viewer' }).count(), 0);
    await p.context().close();
  });
});

describe('forms', () => {
  test('contact form validates, then submits for real', async () => {
    const p = await newPage();
    const s = stamp();
    await p.goto(BASE + '/contact', { waitUntil: 'networkidle' });
    await p.getByRole('button', { name: 'Send message' }).click();
    assert.ok(await visible(p.getByText('Name must be at least 2 characters')));
    await p.getByLabel('Your name').fill(`E2E Parent ${s}`);
    await p.getByLabel('Phone').fill('+91 98765 43210');
    await p.getByLabel('Subject').fill('Batch timings');
    await p.getByLabel('Message').fill(`What are the evening batch timings? ${s}`);
    const [resp] = await Promise.all([p.waitForResponse((r) => r.url().endsWith('/api/enquiries')), p.getByRole('button', { name: 'Send message' }).click()]);
    assert.equal(resp.status(), 201);
    assert.ok(await visible(p.getByText('Message sent')));
    await p.context().close();
  });

  test('a failing API never shows a success message', async () => {
    const p = await newPage();
    await p.route('**/api/enquiries', (route) => route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ success: false, error: { message: 'Something went wrong. Please try again later.' } }) }));
    await p.goto(BASE + '/contact', { waitUntil: 'networkidle' });
    await p.getByLabel('Your name').fill('Failure Test');
    await p.getByLabel('Phone').fill('+91 98765 43210');
    await p.getByLabel('Subject').fill('Testing');
    await p.getByLabel('Message').fill('This request is forced to fail.');
    await p.getByRole('button', { name: 'Send message' }).click();
    assert.ok(await visible(p.getByText('Something went wrong. Please try again later.')));
    assert.equal(await p.getByText('Message sent').count(), 0);
    await p.context().close();
  });

  test('registration enquiry and newsletter submit for real', async () => {
    const p = await newPage();
    const s = stamp();
    await p.goto(BASE + '/join', { waitUntil: 'networkidle' });
    await p.getByLabel("Student's full name").fill(`E2E Player ${s}`);
    await p.getByLabel('Date of birth').fill('2013-05-14');
    await p.getByLabel('Contact phone').fill('+91 91234 56789');
    await p.getByLabel('Parent or guardian name').fill('E2E Guardian');
    await p.getByRole('checkbox').check();
    await p.getByRole('button', { name: 'Submit registration enquiry' }).click();
    assert.ok(await visible(p.getByText('Registration enquiry received')));
    await p.getByLabel('Email address').fill(`e2e${s}@example.com`);
    await p.getByRole('button', { name: 'Subscribe' }).click();
    assert.ok(await visible(p.getByText("You're subscribed")));
    await p.context().close();
  });
});
