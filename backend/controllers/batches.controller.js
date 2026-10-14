import { Batch, BatchEnrollment, StudentProfile } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { ok, created, noContent } from '../utils/respond.js';
import { buildSort, paginate, searchRegex } from '../utils/pagination.js';
import { parseDay } from '../utils/dates.js';
import { ROLES } from '../utils/roles.js';
import { audit } from '../services/audit.service.js';
import { batchIdsInScope, assertBatchAccess, scopeFilter } from '../services/access.service.js';
import { findCoachConflict, enrollStudent, endEnrollment } from '../services/batch.service.js';
import { notifyUsers, athleteUserIdsForBatches, coachUserIdsForBatches } from '../services/notification.service.js';

const SCHEDULE_FIELDS = ['days', 'startTime', 'endTime', 'location'];

async function withCounts(batches) {
  const counts = await BatchEnrollment.aggregate([
    { $match: { batch: { $in: batches.map((b) => b._id) }, status: 'active' } },
    { $group: { _id: '$batch', count: { $sum: 1 } } },
  ]);
  const map = new Map(counts.map((c) => [String(c._id), c.count]));
  return batches.map((b) => ({ ...b, enrolled: map.get(String(b._id)) || 0 }));
}

export async function listBatches(req, res) {
  const { page, limit, sort, q, coach, program, status, day } = req.valid.query;
  const filter = {};
  if (coach) filter.$or = [{ coach }, { assistantCoaches: coach }];
  if (program) filter.program = program;
  if (status) filter.status = status;
  if (day) filter.days = day;
  if (q) filter.name = searchRegex(q);
  scopeFilter(filter, '_id', await batchIdsInScope(req));
  const result = await paginate(Batch, filter, {
    page, limit, sort: buildSort(sort, ['name', 'startTime', 'createdAt', 'status'], { name: 1 }),
    populate: [{ path: 'program', select: 'title' }, { path: 'coach', select: 'name' }, { path: 'assistantCoaches', select: 'name' }],
  });
  ok(res, await withCounts(result.items), result.meta);
}

export async function batchOptions(req, res) {
  const filter = { status: { $in: ['active', 'upcoming', 'paused'] } };
  scopeFilter(filter, '_id', await batchIdsInScope(req));
  ok(res, await Batch.find(filter).select('name status days startTime endTime').sort({ name: 1 }).lean());
}

export async function getBatch(req, res) {
  const { id } = req.valid.params;
  await assertBatchAccess(req, id);
  const batch = await Batch.findById(id).populate('program', 'title').populate('coach', 'name').populate('assistantCoaches', 'name').lean();
  if (!batch) throw ApiError.notFound('Batch not found');
  const enrollments = await BatchEnrollment.find({ batch: id, status: 'active' }).sort({ startDate: 1 }).lean();
  const students = await StudentProfile.find({ _id: { $in: enrollments.map((e) => e.student) } })
    .select('studentCode firstName lastName status playingRole dateOfBirth photo').lean({ virtuals: true });
  const sMap = new Map(students.map((s) => [String(s._id), s]));
  const roster = enrollments.map((e) => ({ enrollmentId: e._id, since: e.startDate, ...sMap.get(String(e.student)) })).filter((r) => r._id);
  ok(res, { ...batch, enrolled: roster.length, roster });
}

function prepare(body) {
  const data = { ...body };
  for (const f of ['startDate', 'endDate']) if (data[f]) data[f] = parseDay(data[f]);
  for (const f of ['program', 'coach', 'startDate', 'endDate']) if (data[f] === null) data[f] = undefined;
  return data;
}

async function assertNoConflict(batchId, merged) {
  const coachIds = [merged.coach, ...(merged.assistantCoaches || [])].filter(Boolean);
  if (!['active', 'upcoming'].includes(merged.status || 'active')) return;
  const conflict = await findCoachConflict({ batchId, coachIds, days: merged.days, startTime: merged.startTime, endTime: merged.endTime });
  if (conflict) throw ApiError.conflict(`Coach schedule conflict with batch "${conflict.name}" (${conflict.startTime}–${conflict.endTime})`);
}

export async function createBatch(req, res) {
  const data = prepare(req.valid.body);
  await assertNoConflict(null, data);
  const batch = await Batch.create(data);
  await audit(req, { action: 'create', entity: 'Batch', entityId: batch._id });
  created(res, batch);
}

export async function updateBatch(req, res) {
  const { id } = req.valid.params;
  await assertBatchAccess(req, id);
  const batch = await Batch.findById(id);
  if (!batch) throw ApiError.notFound('Batch not found');
  const changes = prepare(req.valid.body);
  // Senior coaches may adjust schedules of batches in their scope, nothing else.
  if (req.user.role === ROLES.SENIOR_COACH && Object.keys(changes).some((k) => !SCHEDULE_FIELDS.includes(k))) {
    throw ApiError.forbidden('Senior coaches can only change batch schedule fields (days, times, location)');
  }
  const merged = { ...batch.toObject(), ...changes };
  await assertNoConflict(batch._id, merged);
  if (changes.capacity !== undefined) {
    const count = await BatchEnrollment.countDocuments({ batch: id, status: 'active' });
    if (changes.capacity < count) throw ApiError.badRequest(`Capacity cannot be below current enrollment (${count})`);
  }
  const scheduleChanged = SCHEDULE_FIELDS.some((f) => f in changes && JSON.stringify(changes[f]) !== JSON.stringify(batch[f]));
  batch.set(changes);
  await batch.save();
  if (scheduleChanged) {
    const recipients = [...(await athleteUserIdsForBatches([batch._id])), ...(await coachUserIdsForBatches([batch._id]))].filter((u) => String(u) !== req.user.id);
    await notifyUsers(recipients, {
      type: 'schedule',
      title: `Schedule updated: ${batch.name}`,
      message: `${(batch.days || []).join(', ').toUpperCase()} ${batch.startTime || ''}–${batch.endTime || ''} ${batch.location ? `at ${batch.location}` : ''}`.trim(),
      link: '/portal/my-training',
    });
  }
  await audit(req, { action: 'update', entity: 'Batch', entityId: batch._id, changes: Object.keys(changes) });
  ok(res, batch);
}

export async function deleteBatch(req, res) {
  const { id } = req.valid.params;
  const active = await BatchEnrollment.countDocuments({ batch: id, status: 'active' });
  if (active) throw ApiError.conflict('Remove all students (or mark the batch completed) before deleting it');
  const batch = await Batch.findByIdAndDelete(id);
  if (!batch) throw ApiError.notFound('Batch not found');
  await audit(req, { action: 'delete', entity: 'Batch', entityId: id });
  noContent(res);
}

export async function addStudents(req, res) {
  const { id } = req.valid.params;
  await assertBatchAccess(req, id);
  const results = { added: [], errors: [] };
  for (const studentId of req.valid.body.students) {
    try {
      await enrollStudent({ studentId, batchId: id, by: req.user._id });
      results.added.push(studentId);
    } catch (err) {
      results.errors.push({ student: studentId, message: err.message });
    }
  }
  await audit(req, { action: 'roster_add', entity: 'Batch', entityId: id, changes: results });
  ok(res, results);
}

export async function removeStudent(req, res) {
  const { id, studentId } = req.valid.params;
  await assertBatchAccess(req, id);
  await endEnrollment({ studentId, batchId: id });
  await audit(req, { action: 'roster_remove', entity: 'Batch', entityId: id, summary: `student=${studentId}` });
  noContent(res);
}
