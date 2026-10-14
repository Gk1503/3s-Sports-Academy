/** Creates/updates all MongoDB indexes. Run after each deploy (production sets autoIndex=false). Requires MongoDB 6.0+. */
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../config/db.js';
import '../models/index.js';

await connectDB();
for (const model of Object.values(mongoose.models)) {
  await model.syncIndexes();
  console.log(`  ${model.modelName}: indexes in sync`);
}
await disconnectDB();
