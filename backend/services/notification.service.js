import { BatchEnrollment, Notification, StudentProfile, User, Batch } from '../models/index.js';
import { logger } from '../utils/logger.js';

export async function notifyUsers(userIds, { type = 'system', title, message, link }) {
  const unique = [...new Set(userIds.filter(Boolean).map(String))];
  if (!unique.length) return 0;
  try {
    await Notification.insertMany(unique.map((recipient) => ({ recipient, type, title, message, link })), { ordered: false });
  } catch (err) {
    logger.error('Failed to create notifications', { message: err.message });
  }
  return unique.length;
}

/** Users linked to athletes enrolled in the given batches. */
export async function athleteUserIdsForBatches(batchIds) {
  const studentIds = await BatchEnrollment.find({ batch: { $in: batchIds }, status: 'active' }).distinct('student');
  return StudentProfile.find({ _id: { $in: studentIds }, user: { $exists: true } }).distinct('user');
}

export async function coachUserIdsForBatches(batchIds) {
  const batches = await Batch.find({ _id: { $in: batchIds } }).select('coach assistantCoaches').lean();
  return batches.flatMap((b) => [b.coach, ...(b.assistantCoaches || [])]).filter(Boolean);
}

export async function userIdForStudent(studentId) {
  const s = await StudentProfile.findById(studentId).select('user').lean();
  return s?.user || null;
}

/** Resolve an announcement audience into user ids. */
export async function resolveAudience({ roles = [], batches = [] }) {
  const roleFilter = roles.length ? { role: { $in: roles } } : {};
  if (!batches.length) return User.find({ isActive: true, ...roleFilter }).distinct('_id');
  const ids = [];
  if (!roles.length || roles.includes('athlete')) ids.push(...(await athleteUserIdsForBatches(batches)));
  if (!roles.length || roles.some((r) => r === 'coach' || r === 'senior_coach')) ids.push(...(await coachUserIdsForBatches(batches)));
  if (!roles.length || roles.includes('admin')) ids.push(...(await User.find({ role: 'admin', isActive: true }).distinct('_id')));
  return ids;
}
