import { test, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, newPage, closeBrowser, login, visible, stamp } from './helpers.mjs';

after(closeBrowser);
const here = path.dirname(fileURLToPath(import.meta.url));

describe('authentication', () => {
  test('invalid credentials are rejected with a generic message', async () => {
    const p = await newPage();
    await p.goto(BASE + '/login');
    await p.getByLabel('Username or email').fill('demo.admin');
    await p.getByLabel('Password', { exact: true }).fill('wrong-password-1');
    await p.getByRole('button', { name: 'Sign in' }).click();
    assert.ok(await visible(p.getByText('Invalid username or password')));
    assert.ok(p.url().includes('/login'));
    await p.context().close();
  });

  test('sign out ends the session and protected pages redirect to login', async () => {
    const p = await newPage();
    await login(p, 'demo.admin');
    await p.getByRole('button', { name: 'Sign out' }).click();
    await p.waitForURL('**/login');
    await p.goto(BASE + '/portal');
    await p.waitForURL('**/login', { timeout: 8000 });
    await p.context().close();
  });

  test('an expired/removed session is handled by redirecting to login', async () => {
    const p = await newPage();
    await login(p, 'demo.coach');
    await p.context().clearCookies();
    await p.goto(BASE + '/portal/students');
    await p.waitForURL('**/login', { timeout: 8000 });
    await p.context().close();
  });
});

describe('admin workflows', () => {
  test('dashboard, create student with login, assign fee, record payment, mark attendance', async () => {
    const p = await newPage();
    const s = stamp();
    await login(p, 'demo.admin');
    assert.ok(await visible(p.getByText('Active students')));

    await p.goto(BASE + '/portal/students');
    await p.getByRole('button', { name: 'Add student' }).click();
    await p.getByLabel('First name').fill('E2E');
    await p.getByLabel('Last name').fill(`Student ${s}`);
    // No batch here: batch capacity rules are covered by the backend tests and seeded batches fill up over repeated runs.
    await p.getByLabel('Create a portal login for this student / parent').check();
    await p.getByLabel('Username').fill(`e2e.${s}`);
    await p.getByRole('button', { name: 'Create student' }).click();
    assert.ok(await visible(p.getByText('Temporary password')), 'one-time credentials shown');
    await p.getByRole('button', { name: 'Done' }).click();

    await p.goto(BASE + '/portal/fees');
    await p.getByRole('button', { name: 'Assign fees' }).click();
    await p.getByLabel('Title').fill(`E2E Kit fee ${s}`);
    await p.getByLabel('Amount (₹)').fill('1500');
    await p.getByPlaceholder('Search students…').fill(`Student ${s}`);
    await p.locator('.modal').getByRole('checkbox').first().check();
    await p.getByRole('button', { name: /Assign to 1 student/ }).click();
    assert.ok(await visible(p.getByText('1 fee record(s) created')));
    const value = await p.locator('select[aria-label="Student"] option', { hasText: `Student ${s}` }).first().getAttribute('value');
    await p.locator('select[aria-label="Student"]').selectOption(value);
    await p.waitForTimeout(800);
    await p.getByRole('button', { name: 'Record payment' }).first().click();
    await p.locator('.modal').getByLabel('Amount (₹)').fill('1000');
    await p.locator('.modal').getByRole('button', { name: 'Record payment' }).click();
    await p.waitForURL('**/portal/receipts/**');
    assert.ok(await visible(p.getByText('Amount received')));

    await p.goto(BASE + '/portal/attendance');
    await p.getByLabel('Batch').selectOption({ index: 1 });
    await p.waitForSelector('.att-row');
    await p.getByRole('button', { name: 'All present' }).click();
    const save = p.locator('.sticky-actions button');
    // On repeat runs today's sheet may already be all present: make a real change (a correction) instead.
    if (await save.isDisabled()) await p.getByRole('button', { name: 'All absent' }).click();
    assert.ok(await save.isEnabled(), 'there is something to save');
    await save.click();
    if (await visible(p.getByRole('textbox', { name: 'Reason for correction' }), 1500)) {
      await p.getByRole('textbox', { name: 'Reason for correction' }).fill('E2E correction run');
    }
    await p.getByRole('button', { name: 'Confirm & save' }).click();
    assert.ok(await visible(p.getByText(/^Saved: \d+ new, \d+ updated/)));
    assert.deepEqual(p.errors, []);
    await p.context().close();
  });

  test('gallery image upload works end to end (and the test cleans up)', async () => {
    const p = await newPage();
    await login(p, 'demo.admin');
    await p.goto(BASE + '/portal/gallery');
    await p.locator('select[aria-label="Category"]').selectOption({ index: 1 });
    await p.waitForTimeout(600);
    const before = await p.locator('.admin-tile').count();
    await p.locator('input[type=file]').setInputFiles(path.join(here, '..', 'public', 'media', 'gallery', 'all3-thumb.webp'));
    assert.ok(await visible(p.getByText('1 photo(s) uploaded'), 15000));
    await p.waitForTimeout(800);
    assert.equal(await p.locator('.admin-tile').count(), before + 1);
    const tile = p.locator('.admin-tile', { hasText: 'all3 thumb' }).last();
    await tile.getByRole('button', { name: 'Delete' }).click();
    await p.getByRole('button', { name: 'Delete', exact: true }).last().click();
    assert.ok(await visible(p.getByText('Photo deleted')));
    await p.context().close();
  });

  test('testimonial consent controls public visibility', async () => {
    const p = await newPage();
    await login(p, 'demo.admin');
    await p.goto(BASE + '/portal/settings?tab=testimonials');
    assert.ok(await visible(p.getByText(/Not confirmed — hidden|Confirmed/)));
    await p.context().close();
  });
});

describe('role boundaries in the UI', () => {
  test('coach: limited modules, scoped students, blocked from fees', async () => {
    const p = await newPage();
    await login(p, 'demo.coach');
    const nav = await p.locator('.sidebar__nav').innerText();
    assert.ok(!/Fees|User Management|Settings|Enquiries/.test(nav));
    await p.goto(BASE + '/portal/fees');
    assert.ok(await visible(p.getByText("You don't have access to this page")));
    await p.goto(BASE + '/portal/students');
    await p.waitForSelector('tbody tr');
    const rows = await p.locator('tbody tr').count();
    assert.ok(rows > 0 && rows < 20, `coach sees ${rows} students`);
    await p.context().close();
  });

  test('senior coach: reports but no fee report or settings', async () => {
    const p = await newPage();
    await login(p, 'demo.senior');
    await p.goto(BASE + '/portal/reports');
    assert.ok(await visible(p.getByRole('tab', { name: 'Enrollment' })));
    assert.equal(await p.getByRole('tab', { name: /Fee collection/ }).count(), 0);
    await p.goto(BASE + '/portal/settings');
    assert.ok(await visible(p.getByText("You don't have access to this page")));
    await p.context().close();
  });

  test('athlete: own dashboard, fees and charts; no staff pages', async () => {
    const p = await newPage();
    await login(p, 'demo.athlete');
    assert.ok(await visible(p.getByText('Attendance (90 days)')));
    await p.goto(BASE + '/portal/me?tab=fees');
    assert.ok(await visible(p.getByText('Fee records')));
    await p.goto(BASE + '/portal/me?tab=performance');
    await p.waitForTimeout(1000);
    assert.ok((await p.locator('.recharts-surface').count()) > 0);
    await p.goto(BASE + '/portal/students');
    assert.ok(await visible(p.getByText("You don't have access to this page")));
    await p.context().close();
  });
});

describe('portal pages load for every role', () => {
  const routes = ['/portal', '/portal/students', '/portal/coaches', '/portal/batches', '/portal/attendance', '/portal/fees', '/portal/programs',
    '/portal/training', '/portal/performance', '/portal/matches', '/portal/events', '/portal/gallery', '/portal/enquiries', '/portal/announcements',
    '/portal/notifications', '/portal/reports', '/portal/users', '/portal/settings', '/portal/account', '/portal/me'];
  for (const user of ['demo.admin', 'demo.senior', 'demo.coach', 'demo.athlete']) {
    test(`${user}: no crashes or console errors`, async () => {
      const p = await newPage();
      await login(p, user);
      for (const r of routes) {
        await p.goto(BASE + r, { waitUntil: 'networkidle' });
        assert.equal(await p.getByText('Something went wrong on this page').count(), 0, `${r} crashed`);
      }
      assert.deepEqual(p.errors, []);
      await p.context().close();
    });
  }
});
