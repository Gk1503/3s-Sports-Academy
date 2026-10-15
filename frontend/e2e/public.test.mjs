import { test, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { BASE, newPage, closeBrowser, visible } from './helpers.mjs';

after(closeBrowser);

describe('homepage', () => {
  test('hero renders a photo slideshow (no video) that advances, no page errors', async () => {
    const p = await newPage({ width: 1440 });
    await p.goto(BASE + '/', { waitUntil: 'networkidle' });
    assert.match(await p.locator('h1').innerText(), /BUILD YOUR GAME/i);
    assert.equal(await p.locator('.hero-media video').count(), 0, 'no hero video');
    assert.ok((await p.locator('.hero-slide').count()) > 1, 'several slides');
    assert.equal(await p.locator('.hero-slide img').first().evaluate((i) => getComputedStyle(i).objectFit), 'contain', 'photos are not cropped/zoomed');
    const active = () => p.locator('.hero-slide').evaluateAll((els) => els.findIndex((e) => e.classList.contains('is-active')));
    assert.equal(await active(), 0);
    await p.waitForFunction(() => !document.querySelector('.hero-slide')?.classList.contains('is-active'), null, { timeout: 12000 });
    assert.equal(await p.getByRole('button', { name: /slideshow/i }).count(), 0, 'no pause control');
    assert.deepEqual(p.errors, []);
    await p.context().close();
  });

  test('reduced motion gets a still hero photo', async () => {
    const r = await newPage({ width: 1280, reducedMotion: 'reduce' });
    await r.goto(BASE + '/', { waitUntil: 'networkidle' });
    await r.waitForTimeout(6000);
    assert.equal(await r.locator('.hero-slide').first().getAttribute('class'), 'hero-slide is-active', 'stays on the first photo');
    await r.context().close();
  });

  test('slideshow loads lazily: first photo up front (portrait on phones), later photos one step ahead', async () => {
    const heroFiles = (p) => {
      const urls = [];
      p.on('request', (r) => /\/media\/(video\/hero-poster|gallery\/(ground|3spl1|all10|event5|wt10|all5))[-.]/.test(r.url()) && urls.push(r.url().replace(/^.*\/media\//, '')));
      return urls;
    };
    const m = await newPage({ width: 390, height: 844 });
    const mUrls = heroFiles(m);
    await m.goto(BASE + '/', { waitUntil: 'networkidle' });
    assert.ok(mUrls.includes('video/hero-poster-mobile.webp'), 'phones get the portrait first photo');
    assert.ok(!mUrls.includes('video/hero-poster-desktop.webp'), `phones skip the desktop first photo (${mUrls})`);
    await m.context().close();

    const d = await newPage({ width: 1440 });
    const dUrls = heroFiles(d);
    await d.goto(BASE + '/', { waitUntil: 'networkidle' });
    const full = dUrls.filter((u) => !u.includes('-thumb') && !u.includes('hero-poster'));
    assert.ok(dUrls.includes('video/hero-poster-desktop.webp'));
    assert.ok(full.length <= 1, `at most the next photo is fetched at load, not all of them (${full})`);
    assert.equal(await d.locator('.hero-slide img').count(), 2, 'only the current and next slides are in the DOM');
    await d.context().close();
  });

  test('programs, coaches and contact links use real data and routes', async () => {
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
    assert.equal(await p.locator('a[href^="/join"], a[href^="/login"], a[href^="/portal"]').count(), 0, 'no links to removed pages');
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
    await p.locator('#mobile-menu').getByRole('link', { name: 'About' }).click();
    await p.waitForURL('**/about');
    await p.context().close();
  });

  test('every footer link resolves to a real page', async () => {
    const p = await newPage();
    await p.goto(BASE + '/', { waitUntil: 'networkidle' });
    const hrefs = [...new Set(await p.locator('footer a[href^="/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href'))))];
    assert.ok(hrefs.length >= 5);
    for (const h of hrefs) {
      await p.goto(BASE + h, { waitUntil: 'networkidle' });
      assert.equal(await p.getByText('Page not found').count(), 0, `${h} is a 404`);
    }
    await p.context().close();
  });

  test('unknown routes show the 404 page; removed pages redirect', async () => {
    const p = await newPage();
    await p.goto(BASE + '/does-not-exist', { waitUntil: 'networkidle' });
    assert.ok(await visible(p.getByRole('heading', { name: /Page not found/i })));
    for (const [from, to] of [['/login', '/'], ['/portal/students', '/'], ['/join', '/contact']]) {
      await p.goto(BASE + from, { waitUntil: 'networkidle' });
      assert.equal(new URL(p.url()).pathname, to, `${from} redirects to ${to}`);
    }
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

describe('contact form', () => {
  test('validates, then opens a pre-filled email to the academy', async () => {
    const p = await newPage();
    const cdp = await p.context().newCDPSession(p);
    await cdp.send('Page.enable');
    let mailto;
    cdp.on('Page.frameRequestedNavigation', (e) => { if (e.url.startsWith('mailto:')) mailto = e.url; });
    await p.goto(BASE + '/contact', { waitUntil: 'networkidle' });
    await p.getByRole('button', { name: 'Send message' }).click();
    assert.equal(await p.locator('.field__error').count(), 4, 'name, phone, subject and message are required');
    assert.equal(mailto, undefined, 'an invalid form never opens email');
    await p.getByLabel('Your name').fill('E2E Parent');
    await p.getByLabel('Phone').fill('+91 91234 56789');
    await p.getByLabel('Subject').fill('Batch timings');
    await p.getByLabel('Message').fill('Which batch suits a beginner?');
    await p.getByRole('button', { name: 'Send message' }).click();
    assert.ok(await visible(p.getByText('Almost there')));
    const u = new URL(mailto);
    assert.equal(u.pathname, 'info@3sportsacademy.com');
    assert.equal(u.searchParams.get('subject'), 'Batch timings');
    assert.match(u.searchParams.get('body'), /Which batch suits a beginner\?[\s\S]*Name: E2E Parent[\s\S]*Phone: \+91 91234 56789/);
    await p.context().close();
  });
});
