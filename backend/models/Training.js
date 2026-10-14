import mongoose from 'mongoose';

const { Schema } = mongoose;

const trainingSessionSchema = new Schema(
  {
    batch: { type: Schema.Types.ObjectId, ref: 'Batch', required: true },
    date: { type: Date, required: true },
    startTime: { type: String, match: /^\d{2}:\d{2}$/ },
    endTime: { type: String, match: /^\d{2}:\d{2}$/ },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    focus: [{ type: String, enum: ['batting', 'bowling', 'fielding', 'fitness', 'match_simulation', 'mental'] }],
    objectives: [{ type: String, trim: true, maxlength: 200 }],
    drills: [
      {
        _id: false,
        name: { type: String, required: true, trim: true, maxlength: 120 },
        durationMin: { type: Number, min: 0, max: 600 },
        notes: { type: String, trim: true, maxlength: 500 },
      },
    ],
    coachNotes: { type: String, trim: true, maxlength: 3000 },
    status: { type: String, enum: ['scheduled', 'completed', 'cancelled'], default: 'scheduled' },
    coach: { type: Schema.Types.ObjectId, ref: 'User' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);
trainingSessionSchema.index({ batch: 1, date: -1 });
trainingSessionSchema.index({ coach: 1, date: -1 });
export const TrainingSession = mongoose.model('TrainingSession', trainingSessionSchema);

export const ATTENDANCE_STATUSES = ['present', 'absent', 'late', 'excused'];

const attendanceSchema = new Schema(
  {
    batch: { type: Schema.Types.ObjectId, ref: 'Batch', required: true },
    student: { type: Schema.Types.ObjectId, ref: 'StudentProfile', required: true },
    date: { type: Date, required: true }, // UTC midnight
    session: { type: Schema.Types.ObjectId, ref: 'TrainingSession' },
    // "regular" for the batch's normal daily session, otherwise the training session id.
    sessionKey: { type: String, required: true, default: 'regular' },
    status: { type: String, enum: ATTENDANCE_STATUSES, required: true },
    note: { type: String, trim: true, maxlength: 300 },
    markedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    history: [
      {
        _id: false,
        status: String,
        note: String,
        changedBy: { type: Schema.Types.ObjectId, ref: 'User' },
        changedAt: Date,
        reason: String,
      },
    ],
  },
  { timestamps: true },
);
attendanceSchema.index({ batch: 1, student: 1, date: 1, sessionKey: 1 }, { unique: true });
attendanceSchema.index({ student: 1, date: -1 });
attendanceSchema.index({ batch: 1, date: -1 });
export const Attendance = mongoose.model('Attendance', attendanceSchema);

export const PERF_CATEGORIES = ['batting', 'bowling', 'fielding', 'fitness'];

// Configurable metric definitions; records store values keyed by these.
const metricSchema = new Schema(
  {
    key: { type: String, required: true, match: /^[a-z][a-zA-Z0-9_]{1,40}$/ },
    label: { type: String, required: true, trim: true, maxlength: 60 },
    category: { type: String, enum: PERF_CATEGORIES, required: true },
    unit: { type: String, trim: true, maxlength: 20 },
    type: { type: String, enum: ['number', 'rating'], default: 'number' },
    min: Number,
    max: Number,
    higherIsBetter: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);
metricSchema.index({ key: 1 }, { unique: true });
export const PerformanceMetric = mongoose.model('PerformanceMetric', metricSchema);

const performanceSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: 'StudentProfile', required: true },
    category: { type: String, enum: PERF_CATEGORIES, required: true },
    date: { type: Date, required: true },
    batch: { type: Schema.Types.ObjectId, ref: 'Batch' },
    session: { type: Schema.Types.ObjectId, ref: 'TrainingSession' },
    match: { type: Schema.Types.ObjectId, ref: 'Match' },
    metrics: [{ _id: false, key: { type: String, required: true }, value: { type: Number, required: true } }],
    observations: { type: String, trim: true, maxlength: 2000 },
    recordedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);
performanceSchema.index({ student: 1, category: 1, date: -1 });
performanceSchema.index({ recordedBy: 1, date: -1 });
performanceSchema.index({ batch: 1, date: -1 });
export const PerformanceRecord = mongoose.model('PerformanceRecord', performanceSchema);
