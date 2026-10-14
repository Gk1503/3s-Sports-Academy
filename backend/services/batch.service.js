import { Batch, BatchEnrollment, StudentProfile } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { notifyUsers, userIdForStudent } from './notification.service.js';

const toMinutes = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

/** Find another active batch where any of these coaches is booked at an overlapping time. */
export async function findCoachConflict({ batchId, coachIds, days, startTime, endTime }) {
  if (!coachIds.length || !days?.length || !startTime || !endTime) return null;
  const candidates = await Batch.find({
    _id: { $ne: batchId },
    status: { $in: ['active', 'upcoming'] },
    days: { $in: days },
    $or: [{ coach: { $in: coachIds } }, { assistantCoaches: { $in: coachIds } }],
    startTime: { $exists: true },
    endTime: { $exists: true },
  }).select('name startTime endTime').lean();
  const s = toMinutes(startTime);
  const e = toMinutes(endTime);
  return candidates.find((b) => toMinutes(b.startTime) < e && s < toMinutes(b.endTime)) || null;
}

export async function enrollStudent({ studentId, batchId, by }) {
  const batch = await Batch.findById(batchId).lean();
  if (!batch) throw ApiError.notFound('Batch not found');
  if (batch.status === 'completed') throw ApiError.badRequest('Cannot add students to a completed batch');
  const student = await StudentProfile.findById(studentId).select('status firstName lastName').lean();
  if (!student) throw ApiError.notFound('Student not found');
  if (student.status !== 'active') throw ApiError.badRequest(`${student.firstName} is not an active student`);
  if (await BatchEnrollment.exists({ student: studentId, batch: batchId, status: 'active' })) {
    throw ApiError.conflict(`${student.firstName} is already in this batch`);
  }
  const count = await BatchEnrollment.countDocuments({ batch: batchId, status: 'active' });
  if (count >= batch.capacity) throw ApiError.conflict(`Batch "${batch.name}" is full (capacity ${batch.capacity})`);
  const enrollment = await BatchEnrollment.create({ student: studentId, batch: batchId, assignedBy: by });
  const userId = await userIdForStudent(studentId);
  if (userId) await notifyUsers([userId], { type: 'schedule', title: `You've been added to ${batch.name}`, link: '/portal/my-training' });
  return enrollment;
}

export async function endEnrollment({ studentId, batchId }) {
  const e = await BatchEnrollment.findOneAndUpdate(
    { student: studentId, batch: batchId, status: 'active' },
    { status: 'ended', endDate: new Date() },
    { returnDocument: 'after' },
  );
  if (!e) throw ApiError.notFound('Student is not enrolled in this batch');
  return e;
}
