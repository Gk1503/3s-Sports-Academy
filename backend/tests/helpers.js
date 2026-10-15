import mongoose from 'mongoose';
import { createApp } from '../app.js';
import { connectDB } from '../config/db.js';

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
