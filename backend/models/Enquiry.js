import mongoose from 'mongoose';

const { Schema } = mongoose;

export const ENQUIRY_TYPES = ['registration', 'contact', 'event', 'program'];
export const ENQUIRY_STATUSES = ['new', 'contacted', 'follow_up', 'converted', 'closed', 'spam'];

const enquirySchema = new Schema(
  {
    type: { type: String, enum: ENQUIRY_TYPES, required: true },
    name: { type: String, required: true, trim: true, maxlength: 120 }, // contact person or student name
    studentName: { type: String, trim: true, maxlength: 120 },
    dateOfBirth: Date,
    guardianName: { type: String, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    email: { type: String, trim: true, lowercase: true, maxlength: 160 },
    program: { type: Schema.Types.ObjectId, ref: 'Program' },
    event: { type: Schema.Types.ObjectId, ref: 'Event' },
    experience: { type: String, trim: true, maxlength: 500 },
    preferredBatch: { type: String, trim: true, maxlength: 80 },
    subject: { type: String, trim: true, maxlength: 160 },
    message: { type: String, trim: true, maxlength: 2000 },
    status: { type: String, enum: ENQUIRY_STATUSES, default: 'new' },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User' },
    notes: [
      {
        text: { type: String, required: true, trim: true, maxlength: 1000 },
        by: { type: Schema.Types.ObjectId, ref: 'User' },
        at: { type: Date, default: () => new Date() },
      },
    ],
    fingerprint: { type: String, select: false }, // hash used to detect duplicate submissions
    convertedStudent: { type: Schema.Types.ObjectId, ref: 'StudentProfile' },
  },
  { timestamps: true },
);
enquirySchema.index({ status: 1, createdAt: -1 });
enquirySchema.index({ type: 1, createdAt: -1 });
enquirySchema.index({ fingerprint: 1, createdAt: -1 });
export const Enquiry = mongoose.model('Enquiry', enquirySchema);
