import mongoose from 'mongoose';
import { DAYS } from './CoachProfile.js';

const { Schema } = mongoose;

export const BATCH_STATUSES = ['upcoming', 'active', 'paused', 'completed'];

const batchSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    program: { type: Schema.Types.ObjectId, ref: 'Program' },
    coach: { type: Schema.Types.ObjectId, ref: 'User' },
    assistantCoaches: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    days: [{ type: String, enum: DAYS }],
    startTime: { type: String, match: /^\d{2}:\d{2}$/ },
    endTime: { type: String, match: /^\d{2}:\d{2}$/ },
    location: { type: String, trim: true, maxlength: 160 },
    capacity: { type: Number, min: 1, max: 500, default: 25 },
    status: { type: String, enum: BATCH_STATUSES, default: 'active' },
    startDate: Date,
    endDate: Date,
    description: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true },
);

batchSchema.index({ name: 1 }, { unique: true });
batchSchema.index({ coach: 1, status: 1 });
batchSchema.index({ assistantCoaches: 1 });
batchSchema.index({ program: 1, status: 1 });

export const Batch = mongoose.model('Batch', batchSchema);

const enrollmentSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: 'StudentProfile', required: true },
    batch: { type: Schema.Types.ObjectId, ref: 'Batch', required: true },
    status: { type: String, enum: ['active', 'ended'], default: 'active' },
    startDate: { type: Date, default: () => new Date() },
    endDate: Date,
    assignedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

// One active enrollment per student per batch.
enrollmentSchema.index({ student: 1, batch: 1 }, { unique: true, partialFilterExpression: { status: 'active' } });
enrollmentSchema.index({ batch: 1, status: 1 });

export const BatchEnrollment = mongoose.model('BatchEnrollment', enrollmentSchema);
