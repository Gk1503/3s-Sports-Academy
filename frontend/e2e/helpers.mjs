/**
 * Shared helpers for the browser workflow tests.
 *
 * Prerequisites (see e2e/README.md):
 *   - API running with the demo seed (npm run seed:demo) and RATE_LIMIT_PUBLIC_FORMS raised
 *   - the built frontend served at BASE_URL (default: npx vite preview --port 4173)
 */
import { chromium } from 'playwright-core';

export const BASE = process.env.BASE_URL || 'http://localhost:4173';
export const PASSWORD = process.env.DEMO_PASSWORD || 'DemoPass123';
const CHROME =
  process.env.CHROME_PATH ||
  (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : undefined);

let browser;
export async function getBrowser() {
  browser ??= await chromium.launch({ executablePath: CHROME, channel: CHROME ? undefined : 'chrome', headless: true });
  return browser;
}
export async function closeBrowser() {
  await browser?.close();
  browser = undefined;
}

/** New isolated page that records uncaught errors and console errors. */
export async function newPage({ width = 1280, height = 900, reducedMotion = 'no-preference' } = {}) {
  const b = await getBrowser();
  const ctx = await b.newContext({ viewport: { width, height }, reducedMotion });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => {
    // Expected 4xx responses from deliberate negative tests are not page errors.
    if (m.type() === 'error' && !/status of (400|401|403|404|429|500)/.test(m.text())) page.errors.push(m.text());
  });
  return page;
}

export async function login(page, username) {
  await page.goto(`${BASE}/login`);
  await page.getByLabel('Username or email').fill(username);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL('**/portal');
}

/** Waits for a locator to become visible; resolves true/false instead of throwing. */
export const visible = (locator, timeout = 8000) =>
  locator.first().waitFor({ state: 'visible', timeout }).then(() => true, () => false);

export const stamp = () => Date.now().toString().slice(-7);
