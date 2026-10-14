import mongoose from 'mongoose';

const { Schema } = mongoose;

const contactSchema = new Schema(
  { name: { type: String, trim: true, maxlength: 120 }, phone: { type: String, trim: true, maxlength: 20 }, relation: { type: String, trim: true, maxlength: 40 } },
  { _id: false },
);

export const STUDENT_STATUSES = ['active', 'inactive', 'on_hold', 'graduated', 'left'];
export const PLAYING_ROLES = ['batsman', 'bowler', 'all_rounder', 'wicket_keeper'];
export const BOWLING_STYLES = ['right_arm_fast', 'right_arm_medium', 'right_arm_spin', 'left_arm_fast', 'left_arm_medium', 'left_arm_spin', 'none'];

const studentSchema = new Schema(
  {
    // Login account is optional: young students may not have one.
    user: { type: Schema.Types.ObjectId, ref: 'User' },
    studentCode: { type: String, required: true },
    firstName: { type: String, required: true, trim: true, maxlength: 60 },
    lastName: { type: String, trim: true, maxlength: 60, default: '' },
    dateOfBirth: Date,
    gender: { type: String, enum: ['male', 'female', 'other', 'undisclosed'], default: 'undisclosed' },
    phone: { type: String, trim: true, maxlength: 20 },
    email: { type: String, trim: true, lowercase: true, maxlength: 160 },
    address: { type: String, trim: true, maxlength: 300 },
    guardian: contactSchema,
    emergencyContact: contactSchema,
    playingRole: { type: String, enum: PLAYING_ROLES },
    battingStyle: { type: String, enum: ['right', 'left'] },
    bowlingStyle: { type: String, enum: BOWLING_STYLES },
    program: { type: Schema.Types.ObjectId, ref: 'Program' },
    status: { type: String, enum: STUDENT_STATUSES, default: 'active' },
    enrollmentDate: { type: Date, default: () => new Date() },
    photo: { url: String, key: String, provider: String },
    medicalNotes: { type: String, trim: true, maxlength: 500 },
    notes: { type: String, trim: true, maxlength: 2000 },
    enquiry: { type: Schema.Types.ObjectId, ref: 'Enquiry' },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } },
);

studentSchema.virtual('fullName').get(function fullName() {
  return [this.firstName, this.lastName].filter(Boolean).join(' ');
});

studentSchema.index({ studentCode: 1 }, { unique: true });
studentSchema.index({ user: 1 }, { unique: true, partialFilterExpression: { user: { $exists: true } } });
studentSchema.index({ status: 1, program: 1 });
studentSchema.index({ firstName: 1, lastName: 1 });
studentSchema.index({ enrollmentDate: -1 });

export const StudentProfile = mongoose.model('StudentProfile', studentSchema);
