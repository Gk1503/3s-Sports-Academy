import { test, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { BASE, newPage, closeBrowser } from './helpers.mjs';

after(closeBrowser);

const VIDEO = /\.(mp4|webm)(\?|$)/;
const gone = (p, timeout = 4000) => p.locator('.pencil-intro').waitFor({ state: 'detached', timeout });
const overflow = (p) => p.evaluate(() => getComputedStyle(document.documentElement).overflow);
const noHScroll = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
/** Freezes every running animation at `ms` so a frame can be measured deterministically. */
const seek = (p, ms) => p.evaluate((t) => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = t; }), ms);
const resume = (p) => p.evaluate(() => document.getAnimations().forEach((a) => a.play()));
const drawn = (p) => p.locator('.pencil-intro__line:not(.pencil-intro__line--ghost)').evaluate((el) => 1 - parseFloat(getComputedStyle(el).strokeDashoffset));

describe('self-drawing pencil intro', () => {
  test('fresh homepage load: one continuous line draws the batter progressively, then the real page is revealed and interactive', async () => {
    const p = await newPage({ width: 1440, height: 900 });
    const videos = [];
    p.on('request', (r) => VIDEO.test(r.url()) && r.url().includes('/intro') && videos.push(r.url()));
    await p.goto(BASE + '/');
    await p.waitForSelector('.pencil-intro');
    assert.equal(await p.locator('.pencil-intro').evaluate((el) => getComputedStyle(el).backgroundColor), 'rgb(10, 10, 10)');
    assert.equal(await overflow(p), 'hidden', 'scroll locked while it plays');
    assert.equal(await p.locator('.pencil-intro__line:not(.pencil-intro__line--ghost)').count(), 1, 'a single continuous path');
    assert.equal(await p.locator('.pencil-intro__line').first().evaluate((el) => (el.getAttribute('d').match(/M/g) || []).length), 1, 'never lifts the pen');

    await seek(p, 200);
    assert.equal(await drawn(p), 0, 'nothing drawn on the navy screen at first');
    await seek(p, 1200);
    const a = await drawn(p);
    await seek(p, 2400);
    const b = await drawn(p);
    await seek(p, 3800);
    assert.ok(a > 0.05 && b > a && b < 1, `draws progressively (${a.toFixed(2)} -> ${b.toFixed(2)})`);
    assert.equal(await drawn(p), 1, 'fully drawn');
    const box = await p.locator('.pencil-intro__svg').evaluate((el) => el.getBoundingClientRect().toJSON());
    assert.ok(box.x >= 0 && box.right <= 1440 && box.bottom <= 900, 'drawing fits the viewport');
    assert.ok(Math.abs(box.width / box.height - 1.5) < 0.01, 'drawing keeps its aspect ratio');

    await resume(p);
    await gone(p, 4000);
    assert.equal(await overflow(p), 'visible', 'scroll restored');
    assert.equal(await p.evaluate(() => document.documentElement.classList.contains('intro-active')), false);
    await p.locator('header a[href="/about"]').first().click();
    await p.waitForURL('**/about');
    assert.deepEqual(videos, [], 'no intro video is downloaded');
    assert.deepEqual(p.errors, []);
    await p.context().close();
  });

  test('plays again on refresh, not on internal navigation back to Home', async () => {
    const p = await newPage({ width: 1440 });
    await p.goto(BASE + '/');
    await p.locator('.pencil-intro__skip').click();
    await gone(p, 1000);
    await p.locator('header a[href="/about"]').first().click();
    await p.waitForURL('**/about');
    await p.locator('header a[href="/"]').first().click();
    await p.waitForURL(BASE + '/');
    await p.waitForTimeout(500);
    assert.equal(await p.locator('.pencil-intro').count(), 0, 'no replay on client-side navigation');
    await p.reload();
    await p.waitForSelector('.pencil-intro', { timeout: 3000 });
    await p.context().close();
  });

  test('not shown on a direct load of another public page', async () => {
    const p = await newPage();
    for (const path of ['/about', '/gallery', '/contact']) {
      await p.goto(BASE + path, { waitUntil: 'networkidle' });
      assert.equal(await p.locator('.pencil-intro').count(), 0, path);
    }
    await p.context().close();
  });

  test('Skip intro removes the overlay at once; Escape does too; focus stays on Skip while it plays', async () => {
    const p = await newPage();
    await p.goto(BASE + '/');
    await p.waitForSelector('.pencil-intro');
    await p.keyboard.press('Tab');
    assert.equal(await p.evaluate(() => document.activeElement?.textContent), 'Skip intro');
    await p.getByRole('button', { name: 'Skip intro' }).click();
    await gone(p, 1000);
    assert.equal(await overflow(p), 'visible');

    await p.reload();
    await p.waitForSelector('.pencil-intro');
    await p.keyboard.press('Escape');
    await gone(p, 1000);
    await p.context().close();
  });

  test('reduced motion: no intro', async () => {
    const p = await newPage({ reducedMotion: 'reduce' });
    await p.goto(BASE + '/', { waitUntil: 'networkidle' });
    assert.equal(await p.locator('.pencil-intro').count(), 0);
    await p.context().close();
  });

  test('if the animation never finishes, the page is revealed anyway', async () => {
    const p = await newPage();
    await p.goto(BASE + '/');
    await p.waitForSelector('.pencil-intro');
    await p.evaluate(() => document.getAnimations().forEach((a) => a.pause())); // animationend will never fire
    await gone(p, 8000);
    assert.equal(await overflow(p), 'visible');
    await p.context().close();
  });

  test('mobile 390x844: drawing fits the width, no horizontal overflow', async () => {
    const p = await newPage({ width: 390, height: 844 });
    await p.goto(BASE + '/');
    await p.waitForSelector('.pencil-intro');
    const r = await p.locator('.pencil-intro__svg').evaluate((el) => el.getBoundingClientRect().toJSON());
    assert.ok(r.x >= 0 && r.right <= 390 && r.width >= 340, `fits and uses the width (${r.width})`);
    assert.equal(await noHScroll(p), true);
    await gone(p, 8000);
    assert.equal(await noHScroll(p), true);
    assert.deepEqual(p.errors, []);
    await p.context().close();
  });
});
