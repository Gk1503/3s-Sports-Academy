import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../app.js';
import { connectDB } from '../config/db.js';
import { createAccount } from '../controllers/users.controller.js';

export const PASSWORD = 'TestPass123';

export async function setup() {
  if (!process.env.MONGODB_URI?.includes('test')) throw new Error('Refusing to run tests against a non-test database');
  await connectDB(process.env.MONGODB_URI, { retries: 1 });
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
  return createApp();
}

export async function teardown() {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
}

export async function makeUser(username, role) {
  return (await createAccount({ name: username, username, role, password: PASSWORD })).user;
}

/** A supertest agent that keeps the auth cookie and sends the CSRF header. */
export async function login(app, username) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').set('X-Requested-With', 'XMLHttpRequest').send({ identifier: username, password: PASSWORD });
  if (res.status !== 200) throw new Error(`Login failed for ${username}: ${res.status} ${JSON.stringify(res.body)}`);
  const wrap = (method) => (url) => agent[method](url).set('X-Requested-With', 'XMLHttpRequest');
  return { get: wrap('get'), post: wrap('post'), patch: wrap('patch'), put: wrap('put'), delete: wrap('delete'), agent };
}

export const today = () => new Date().toISOString().slice(0, 10);
export const daysFromToday = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
