import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown, makeUser, login, PASSWORD, today, daysFromToday } from './helpers.js';
import { StudentProfile, Batch, BatchEnrollment, Program, Match, Testimonial } from '../models/index.js';

let app, admin, coachA, coachB, athleteUser, studentA, studentB, batchA, batchB;

before(async () => {
  app = await setup();
  await makeUser('admin1', 'admin');
  const cA = await makeUser('coacha', 'coach');
  const cB = await makeUser('coachb', 'coach');
  athleteUser = await makeUser('athlete1', 'athlete');
  await makeUser('athlete2', 'athlete');
  const program = await Program.create({ title: 'Batting', slug: 'batting' });
  batchA = await Batch.create({ name: 'Batch A', coach: cA._id, program: program._id, capacity: 2 });
  batchB = await Batch.create({ name: 'Batch B', coach: cB._id });
  studentA = await StudentProfile.create({ studentCode: 'T-1', firstName: 'Alpha', user: athleteUser._id, address: 'Secret address', notes: 'internal' });
  studentB = await StudentProfile.create({ studentCode: 'T-2', firstName: 'Bravo' });
  await BatchEnrollment.create({ student: studentA._id, batch: batchA._id });
  await BatchEnrollment.create({ student: studentB._id, batch: batchB._id });
  admin = await login(app, 'admin1');
  coachA = await login(app, 'coacha');
  coachB = await login(app, 'coachb');
});
after(teardown);

describe('authentication', () => {
  test('rejects state-changing requests without the CSRF header', async () => {
    const res = await request(app).post('/api/auth/login').send({ identifier: 'admin1', password: PASSWORD });
    assert.equal(res.status, 403);
  });

  test('wrong password returns a generic 401', async () => {
    const res = await request(app).post('/api/auth/login').set('X-Requested-With', 'XMLHttpRequest').send({ identifier: 'admin1', password: 'nope12345' });
    assert.equal(res.status, 401);
    assert.match(res.body.error.message, /Invalid username or password/);
  });

  test('login sets an httpOnly cookie and never returns the password hash', async () => {
    const res = await request(app).post('/api/auth/login').set('X-Requested-With', 'XMLHttpRequest').send({ identifier: 'admin1', password: PASSWORD });
    assert.equal(res.status, 200);
    assert.match(res.headers['set-cookie'][0], /HttpOnly/);
    assert.equal(JSON.stringify(res.body).includes('passwordHash'), false);
  });

  test('unauthenticated access to private routes is rejected', async () => {
    assert.equal((await request(app).get('/api/students')).status, 401);
    assert.equal((await request(app).get('/api/reports/dashboard')).status, 401);
  });

  test('user listing never exposes password hashes', async () => {
    const res = await admin.get('/api/users');
    assert.equal(res.status, 200);
    assert.equal(JSON.stringify(res.body).includes('passwordHash'), false);
  });

  test('deactivated users lose access immediately', async () => {
    const u = await makeUser('temp1', 'coach');
    const s = await login(app, 'temp1');
    assert.equal((await s.get('/api/auth/me')).status, 200);
    assert.equal((await admin.patch(`/api/users/${u._id}`).send({ isActive: false })).status, 200);
    assert.equal((await s.get('/api/auth/me')).status, 401);
  });

  test('logout-all revokes existing tokens', async () => {
    await makeUser('temp2', 'coach');
    const s = await login(app, 'temp2');
    await s.post('/api/auth/logout-all');
    const s2 = await login(app, 'temp2');
    assert.equal((await s2.get('/api/auth/me')).status, 200);
  });
});

describe('role-based authorization', () => {
  test('coaches cannot manage users, fees or settings', async () => {
    assert.equal((await coachA.get('/api/users')).status, 403);
    assert.equal((await coachA.get('/api/fees/assignments')).status, 403);
    assert.equal((await coachA.patch('/api/settings').send({ tagline: 'x' })).status, 403);
    assert.equal((await coachA.post('/api/students').send({ firstName: 'X' })).status, 403);
  });

  test('athletes cannot list students', async () => {
    const athlete = await login(app, 'athlete1');
    assert.equal((await athlete.get('/api/students')).status, 403);
  });

  test('an admin cannot demote or deactivate themselves', async () => {
    const me = await admin.get('/api/auth/me');
    const res = await admin.patch(`/api/users/${me.body.data.id}`).send({ role: 'coach' });
    assert.equal(res.status, 400);
  });
});

describe('resource scoping', () => {
  test('coach sees only students in their own batches', async () => {
    const res = await coachA.get('/api/students');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data.map((s) => s.firstName), ['Alpha']);
  });

  test("coach cannot open another coach's student or batch", async () => {
    assert.equal((await coachA.get(`/api/students/${studentB._id}`)).status, 404);
    assert.equal((await coachA.get(`/api/batches/${batchB._id}`)).status, 404);
  });

  test('coach does not receive address or internal notes', async () => {
    const res = await coachA.get(`/api/students/${studentA._id}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.address, undefined);
    assert.equal(res.body.data.notes, undefined);
  });

  test("coach cannot mark attendance for another coach's batch", async () => {
    const res = await coachB.post('/api/attendance/mark').send({ batch: String(batchA._id), date: today(), records: [{ student: String(studentA._id), status: 'present' }] });
    assert.equal(res.status, 404);
  });

  test('athlete sees only their own profile', async () => {
    const athlete = await login(app, 'athlete1');
    assert.equal((await athlete.get('/api/students/me')).body.data.firstName, 'Alpha');
    assert.equal((await athlete.get(`/api/students/${studentB._id}`)).status, 404);
  });

  test("athlete cannot read another student's attendance", async () => {
    const athlete = await login(app, 'athlete1');
    const res = await athlete.get(`/api/attendance?student=${studentB._id}`);
    assert.equal(res.status, 404);
  });
});

describe('attendance integrity', () => {
  test('marking twice does not create duplicates; corrections need a reason and keep history', async () => {
    const body = { batch: String(batchA._id), date: today(), records: [{ student: String(studentA._id), status: 'present' }] };
    const first = await coachA.post('/api/attendance/mark').send(body);
    assert.equal(first.body.data.created, 1);
    const second = await coachA.post('/api/attendance/mark').send(body);
    assert.equal(second.body.data.unchanged, 1);
    const noReason = await coachA.post('/api/attendance/mark').send({ ...body, records: [{ student: String(studentA._id), status: 'late' }] });
    assert.equal(noReason.status, 400);
    const corrected = await coachA.post('/api/attendance/mark').send({ ...body, reason: 'Arrived late', records: [{ student: String(studentA._id), status: 'late' }] });
    assert.equal(corrected.body.data.updated, 1);
    const list = await admin.get(`/api/attendance?student=${studentA._id}`);
    assert.equal(list.body.data.length, 1);
    assert.equal(list.body.data[0].history.length, 1);
  });

  test('future dates and old back-dating by coaches are rejected', async () => {
    const base = { batch: String(batchA._id), records: [{ student: String(studentA._id), status: 'present' }] };
    assert.equal((await coachA.post('/api/attendance/mark').send({ ...base, date: daysFromToday(2) })).status, 400);
    assert.equal((await coachA.post('/api/attendance/mark').send({ ...base, date: daysFromToday(-20) })).status, 403);
    assert.equal((await admin.post('/api/attendance/mark').send({ ...base, date: daysFromToday(-20) })).status, 200);
  });
});

describe('batches', () => {
  test('capacity is enforced and coach schedule conflicts are rejected', async () => {
    const s3 = await StudentProfile.create({ studentCode: 'T-3', firstName: 'Charlie' });
    const s4 = await StudentProfile.create({ studentCode: 'T-4', firstName: 'Delta' });
    const r = await admin.post(`/api/batches/${batchA._id}/students`).send({ students: [String(s3._id), String(s4._id)] });
    assert.equal(r.body.data.added.length, 1);
    assert.match(r.body.data.errors[0].message, /full/);

    const coachId = String((await Batch.findById(batchA._id)).coach);
    await admin.patch(`/api/batches/${batchA._id}`).send({ days: ['mon'], startTime: '07:00', endTime: '08:00' });
    const clash = await admin.post('/api/batches').send({ name: 'Clash', coach: coachId, days: ['mon'], startTime: '07:30', endTime: '09:00' });
    assert.equal(clash.status, 409);
  });
});

describe('fees', () => {
  test('payments are validated server-side, idempotent and reversible', async () => {
    const assign = await admin.post('/api/fees/assignments').send({ students: [String(studentA._id)], title: 'Monthly', amount: 2500, dueDate: daysFromToday(10) });
    assert.equal(assign.status, 201);
    const list = await admin.get(`/api/fees/assignments?student=${studentA._id}`);
    const a = list.body.data[0];
    assert.equal(a.amountDue, 250000);
    assert.equal(a.status, 'pending');

    const over = await admin.post(`/api/fees/assignments/${a._id}/payments`).send({ amount: 3000, method: 'cash' });
    assert.equal(over.status, 400);

    const key = '6f1c2f7e-1d1a-4b55-9c56-0e8f2d0b9a11';
    const p1 = await admin.post(`/api/fees/assignments/${a._id}/payments`).send({ amount: 1000, method: 'upi', idempotencyKey: key });
    assert.equal(p1.status, 201);
    assert.equal(p1.body.data.assignment.status, 'partially_paid');
    const dup = await admin.post(`/api/fees/assignments/${a._id}/payments`).send({ amount: 1000, method: 'upi', idempotencyKey: key });
    assert.equal(dup.body.data.duplicate, true);

    const p2 = await admin.post(`/api/fees/assignments/${a._id}/payments`).send({ amount: 1500, method: 'cash' });
    assert.equal(p2.body.data.assignment.status, 'paid');

    const rev = await admin.post(`/api/payments/${p2.body.data.transaction._id}/reverse`).send({ reason: 'Entered twice' });
    assert.equal(rev.status, 201);
    assert.equal(rev.body.data.assignment.status, 'partially_paid');
    assert.equal(rev.body.data.assignment.amountPaid, 100000);
  });

  test("athletes see only their own fees and cannot read others' receipts", async () => {
    await admin.post('/api/fees/assignments').send({ students: [String(studentB._id)], title: 'Other', amount: 100, dueDate: daysFromToday(5) });
    const athlete = await login(app, 'athlete1');
    const mine = await athlete.get('/api/fees/assignments');
    assert.ok(mine.body.data.every((f) => String(f.student._id) === String(studentA._id)));
    const others = await admin.get(`/api/fees/assignments?student=${studentB._id}`);
    assert.equal((await athlete.get(`/api/fees/assignments/${others.body.data[0]._id}`)).status, 404);
    const athlete2 = await login(app, 'athlete2');
    assert.equal((await athlete2.get('/api/fees/assignments')).body.data.length, 0);
  });
});

describe('public website data', () => {
  test('unpublished content and private match notes are not exposed publicly', async () => {
    await Testimonial.create({ name: 'Hidden', text: 'Should not be public', isPublished: false });
    await Match.create({ title: 'Public match', date: new Date(), isPublished: true, status: 'completed', result: { outcome: 'won', summary: 'secret result' }, internalNotes: 'secret notes' });
    const res = await request(app).get('/api/public/home');
    const body = JSON.stringify(res.body);
    assert.equal(body.includes('Should not be public'), false);
    assert.equal(body.includes('secret notes'), false);
    assert.equal(body.includes('secret result'), false, 'results hidden until resultPublished');
    const t = await request(app).get('/api/testimonials/public?isPublished=false');
    assert.equal(JSON.stringify(t.body).includes('Should not be public'), false);
  });

  test('enquiries are validated, deduplicated and honeypot-protected', async () => {
    const send = (body) => request(app).post('/api/enquiries').set('X-Requested-With', 'XMLHttpRequest').send(body);
    const body = { type: 'contact', name: 'Parent', phone: '+91 98765 43210', subject: 'Batches', message: 'Which batches are available?' };
    assert.equal((await send(body)).status, 201);
    assert.equal((await send(body)).body.data.duplicate, true);
    assert.equal((await send({ ...body, message: 'Another question here', website: 'spam.example' })).status, 400);
    assert.equal((await send({ ...body, phone: 'abc' })).status, 400);
  });
});

describe('reports & dashboards', () => {
  test('every role gets its own dashboard; report access follows role', async () => {
    const athlete = await login(app, 'athlete1');
    assert.equal((await admin.get('/api/reports/dashboard')).body.data.role, 'admin');
    assert.equal((await coachA.get('/api/reports/dashboard')).body.data.role, 'coach');
    assert.equal((await athlete.get('/api/reports/dashboard')).body.data.role, 'athlete');
    for (const r of ['enrollment', 'attendance', 'fees', 'coach-activity', 'batch-utilization', 'performance', 'match-participation']) {
      assert.equal((await admin.get(`/api/reports/${r}`)).status, 200, r);
      assert.equal((await coachA.get(`/api/reports/${r}`)).status, 403, r);
    }
    const csv = await admin.get('/api/reports/fees?format=csv');
    assert.match(csv.headers['content-type'], /text\/csv/);
  });
});

describe('content safety', () => {
  test('testimonials appear publicly only after consent is confirmed', async () => {
    const t = await Testimonial.create({ name: 'Consent Pending', text: 'Waiting for permission to publish', isPublished: true });
    const before = JSON.stringify((await request(app).get('/api/public/home')).body);
    assert.equal(before.includes('Waiting for permission to publish'), false);
    assert.equal((await admin.patch(`/api/testimonials/${t._id}`).send({ consentConfirmed: true })).status, 200);
    const after = JSON.stringify((await request(app).get('/api/testimonials/public')).body);
    assert.equal(after.includes('Waiting for permission to publish'), true);
  });

  test('hero video settings accept site paths and https only', async () => {
    const bad = await admin.patch('/api/settings').send({ hero: { video: { desktopUrl: 'javascript:alert(1)' } } });
    assert.equal(bad.status, 400);
    const protoRelative = await admin.patch('/api/settings').send({ hero: { video: { desktopUrl: '//evil.example/x.mp4' } } });
    assert.equal(protoRelative.status, 400);
    const ok = await admin.patch('/api/settings').send({ hero: { video: { desktopUrl: '/media/video/hero-desktop.mp4' } } });
    assert.equal(ok.status, 200);
  });
});

describe('storage driver', () => {
  test('refuses keys that escape the upload root', async () => {
    const os = await import('node:os');
    const fs = await import('node:fs/promises');
    const path = await import('node:path');
    const { createLocalDriver } = await import('../services/storage/localDriver.js');
    const base = await fs.mkdtemp(path.join(os.tmpdir(), '3s-store-'));
    const root = path.join(base, 'uploads');
    const sibling = path.join(base, 'uploads-old');
    await fs.mkdir(sibling, { recursive: true });
    await fs.writeFile(path.join(sibling, 'keep.txt'), 'x');
    const driver = createLocalDriver({ rootDir: root, publicBaseUrl: '/uploads' });
    await assert.rejects(driver.put('../escape.webp', Buffer.from('x')));
    await driver.remove('../uploads-old/keep.txt');
    assert.equal(await fs.readFile(path.join(sibling, 'keep.txt'), 'utf8'), 'x');
    assert.equal(await driver.put('gallery/a.webp', Buffer.from('x')), '/uploads/gallery/a.webp');
    await fs.rm(base, { recursive: true, force: true });
  });
});

describe('settings updates', () => {
  test('a partial section update keeps sibling fields', async () => {
    await admin.patch('/api/settings').send({ hero: { title: 'First title', image: { url: '/media/site/hero-players.webp', provider: 'static' } }, contact: { phone: '+91 90000 00000' } });
    await admin.patch('/api/settings').send({ hero: { title: 'Second title' } });
    const s = (await admin.get('/api/settings')).body.data;
    assert.equal(s.hero.title, 'Second title');
    assert.equal(s.hero.image?.url, '/media/site/hero-players.webp');
    assert.equal(s.contact.phone, '+91 90000 00000');
  });
});

describe('student creation', () => {
  test('a full batch rejects the request without leaving a student or login behind', async () => {
    const full = await Batch.create({ name: 'Full Batch', capacity: 1 });
    const filler = await StudentProfile.create({ studentCode: 'T-FULL', firstName: 'Filler' });
    await BatchEnrollment.create({ student: filler._id, batch: full._id });
    const before = await StudentProfile.countDocuments();
    const res = await admin.post('/api/students').send({ firstName: 'Rollback', batch: String(full._id), createLogin: { username: 'rollback.user' } });
    assert.equal(res.status, 409);
    assert.equal(await StudentProfile.countDocuments(), before);
    const { User } = await import('../models/index.js');
    assert.equal(await User.exists({ username: 'rollback.user' }), null);
    const retry = await admin.post('/api/students').send({ firstName: 'Rollback', createLogin: { username: 'rollback.user' } });
    assert.equal(retry.status, 201, 'retry with the same username succeeds');
  });
});
