import mongoose from 'mongoose';
import { ALL_ROLES } from '../utils/roles.js';

const { Schema } = mongoose;

const announcementSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    body: { type: String, required: true, trim: true, maxlength: 5000 },
    audience: {
      roles: [{ type: String, enum: ALL_ROLES }], // empty = all signed-in users
      batches: [{ type: Schema.Types.ObjectId, ref: 'Batch' }], // narrows athletes/coaches to these batches
    },
    isPublic: { type: Boolean, default: false }, // also shown on the public website
    pinned: { type: Boolean, default: false },
    publishAt: { type: Date, default: () => new Date() },
    expiresAt: Date,
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);
announcementSchema.index({ publishAt: -1 });
announcementSchema.index({ isPublic: 1, publishAt: -1 });
export const Announcement = mongoose.model('Announcement', announcementSchema);

export const NOTIFICATION_TYPES = ['announcement', 'training', 'schedule', 'attendance', 'fee', 'match', 'event', 'system'];

const notificationSchema = new Schema(
  {
    recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, default: 'system' },
    title: { type: String, required: true, maxlength: 160 },
    message: { type: String, maxlength: 600 },
    link: { type: String, maxlength: 200 },
    readAt: Date,
  },
  { timestamps: true },
);
notificationSchema.index({ recipient: 1, readAt: 1, createdAt: -1 });
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 180 });
export const Notification = mongoose.model('Notification', notificationSchema);

const auditSchema = new Schema(
  {
    actor: { type: Schema.Types.ObjectId, ref: 'User' },
    action: { type: String, required: true },
    entity: { type: String, required: true },
    entityId: Schema.Types.ObjectId,
    summary: String,
    changes: Schema.Types.Mixed,
    ip: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
auditSchema.index({ entity: 1, entityId: 1, createdAt: -1 });
auditSchema.index({ actor: 1, createdAt: -1 });
auditSchema.index({ createdAt: -1 });
export const AuditLog = mongoose.model('AuditLog', auditSchema);
