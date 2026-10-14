import mongoose from 'mongoose';
import { Batch, BatchEnrollment, CoachProfile, StudentProfile } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { ROLES } from '../utils/roles.js';

/**
 * Resource-level access rules (all enforced server side):
 *  - admin: everything
 *  - senior_coach: batches they coach/assist, plus batches of coaches they supervise
 *  - coach: batches they coach/assist
 *  - athlete: only their own student profile
 * Results are memoised per request on req.accessCache.
 */
function cache(req) {
  if (!req.accessCache) req.accessCache = {};
  return req.accessCache;
}

export async function coachIdsInScope(req) {
  const c = cache(req);
  if (c.coachIds) return c.coachIds;
  const ids = [req.user._id];
  if (req.user.role === ROLES.SENIOR_COACH) {
    ids.push(...(await CoachProfile.find({ supervisor: req.user._id }).distinct('user')));
  }
  c.coachIds = ids;
  return ids;
}

/** Batch ids the user may access, or null meaning "all". */
export async function batchIdsInScope(req) {
  const { role } = req.user;
  if (role === ROLES.ADMIN) return null;
  const c = cache(req);
  if (c.batchIds) return c.batchIds;
  if (role === ROLES.ATHLETE) {
    const student = await ownStudent(req);
    c.batchIds = student ? await BatchEnrollment.find({ student: student._id, status: 'active' }).distinct('batch') : [];
    return c.batchIds;
  }
  const coachIds = await coachIdsInScope(req);
  c.batchIds = await Batch.find({ $or: [{ coach: { $in: coachIds } }, { assistantCoaches: { $in: coachIds } }] }).distinct('_id');
  return c.batchIds;
}

/** Student ids the user may access, or null meaning "all". */
export async function studentIdsInScope(req) {
  const { role } = req.user;
  if (role === ROLES.ADMIN) return null;
  const c = cache(req);
  if (c.studentIds) return c.studentIds;
  if (role === ROLES.ATHLETE) {
    const student = await ownStudent(req);
    c.studentIds = student ? [student._id] : [];
    return c.studentIds;
  }
  const batchIds = await batchIdsInScope(req);
  c.studentIds = await BatchEnrollment.find({ batch: { $in: batchIds }, status: 'active' }).distinct('student');
  return c.studentIds;
}

export async function ownStudent(req) {
  const c = cache(req);
  if (c.ownStudent !== undefined) return c.ownStudent;
  c.ownStudent = req.user.role === ROLES.ATHLETE ? await StudentProfile.findOne({ user: req.user._id }).lean() : null;
  return c.ownStudent;
}

const includesId = (list, id) => list.some((x) => String(x) === String(id));

export async function canAccessStudent(req, studentId) {
  if (!mongoose.isValidObjectId(studentId)) return false;
  const ids = await studentIdsInScope(req);
  return ids === null || includesId(ids, studentId);
}

export async function assertStudentAccess(req, studentId) {
  if (!(await canAccessStudent(req, studentId))) throw ApiError.notFound('Student not found');
}

export async function canAccessBatch(req, batchId) {
  if (!mongoose.isValidObjectId(batchId)) return false;
  const ids = await batchIdsInScope(req);
  return ids === null || includesId(ids, batchId);
}

export async function assertBatchAccess(req, batchId) {
  if (!(await canAccessBatch(req, batchId))) throw ApiError.notFound('Batch not found');
}

/** Restrict a Mongo filter's field to the ids in scope (no-op for admins). */
export function scopeFilter(filter, field, ids) {
  if (ids === null) return filter;
  const existing = filter[field];
  if (existing && !existing.$in) {
    // A specific id was requested: keep it only if in scope.
    filter[field] = includesId(ids, existing) ? existing : { $in: [] };
  } else {
    filter[field] = { $in: ids };
  }
  return filter;
}
