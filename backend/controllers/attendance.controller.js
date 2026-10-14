import mongoose from 'mongoose';
import { Attendance, BatchEnrollment, StudentProfile, TrainingSession, Batch } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { ok } from '../utils/respond.js';
import { paginate } from '../utils/pagination.js';
import { parseDay, addDays, todayUTC } from '../utils/dates.js';
import { sendCSV } from '../utils/csv.js';
import { ROLES } from '../utils/roles.js';
import { audit } from '../services/audit.service.js';
import { assertBatchAccess, studentIdsInScope, batchIdsInScope, scopeFilter, assertStudentAccess } from '../services/access.service.js';
import { notifyUsers } from '../services/notification.service.js';

// Coaches may record attendance for the last few days; older changes need a senior coach or admin.
const COACH_BACKDATE_DAYS = 3;
const canCorrectAnyDate = (user) => [ROLES.ADMIN, ROLES.SENIOR_COACH].includes(user.role);

export async function getSheet(req, res) {
  const { batch, date, session } = req.valid.query;
  await assertBatchAccess(req, batch);
  const day = parseDay(date);
  const sessionKey = session || 'regular';
  if (session && !(await TrainingSession.exists({ _id: session, batch }))) throw ApiError.badRequest('Session does not belong to this batch');
  const enrollments = await BatchEnrollment.find({
    batch, startDate: { $lt: addDays(day, 1) },
    $or: [{ status: 'active' }, { endDate: { $gte: day } }],
  }).lean();
  const studentIds = enrollments.map((e) => e.student);
  const [students, records, batchDoc] = await Promise.all([
    StudentProfile.find({ _id: { $in: studentIds } }).select('studentCode firstName lastName photo').sort({ firstName: 1 }).lean({ virtuals: true }),
    Attendance.find({ batch, date: day, sessionKey }).populate('markedBy', 'name').lean(),
    Batch.findById(batch).select('name days startTime endTime').lean(),
  ]);
  const rMap = new Map(records.map((r) => [String(r.student), r]));
  ok(res, {
    batch: batchDoc,
    date,
    sessionKey,
    alreadyMarked: records.length > 0,
    rows: students.map((s) => {
      const r = rMap.get(String(s._id));
      return { student: s, status: r?.status ?? null, note: r?.note ?? '', markedBy: r?.markedBy?.name ?? null, updatedAt: r?.updatedAt ?? null, corrections: r?.history?.length ?? 0 };
    }),
  });
}

export async function markAttendance(req, res) {
  const { batch, date, session, records, reason } = req.valid.body;
  await assertBatchAccess(req, batch);
  const day = parseDay(date);
  if (day > todayUTC()) throw ApiError.badRequest('Attendance cannot be recorded for a future date');
  if (!canCorrectAnyDate(req.user) && day < addDays(todayUTC(), -COACH_BACKDATE_DAYS)) {
    throw ApiError.forbidden(`Coaches can record attendance for the last ${COACH_BACKDATE_DAYS} days only. Ask a senior coach or admin to correct older records.`);
  }
  if (session && !(await TrainingSession.exists({ _id: session, batch }))) throw ApiError.badRequest('Session does not belong to this batch');
  const sessionKey = session || 'regular';

  const enrolled = new Set((await BatchEnrollment.find({ batch, status: 'active' }).distinct('student')).map(String));
  const existing = await Attendance.find({ batch, date: day, sessionKey, student: { $in: records.map((r) => r.student) } });
  const exMap = new Map(existing.map((e) => [String(e.student), e]));

  const summary = { created: 0, updated: 0, unchanged: 0, skipped: [] };
  const ops = [];
  const absentStudents = [];
  for (const r of records) {
    const prev = exMap.get(r.student);
    if (!prev) {
      if (!enrolled.has(r.student)) {
        summary.skipped.push({ student: r.student, reason: 'Not enrolled in this batch' });
        continue;
      }
      ops.push({ insertOne: { document: { batch, student: r.student, date: day, session, sessionKey, status: r.status, note: r.note, markedBy: req.user._id } } });
      summary.created++;
      if (r.status === 'absent') absentStudents.push(r.student);
    } else if (prev.status !== r.status || (r.note ?? '') !== (prev.note ?? '')) {
      // Correction: keep previous value in history and require a reason for status changes.
      if (prev.status !== r.status && !reason) throw ApiError.badRequest('A reason is required when correcting existing attendance');
      ops.push({
        updateOne: {
          filter: { _id: prev._id },
          update: {
            $set: { status: r.status, note: r.note, markedBy: req.user._id },
            $push: { history: { status: prev.status, note: prev.note, changedBy: req.user._id, changedAt: new Date(), reason } },
          },
        },
      });
      summary.updated++;
    } else {
      summary.unchanged++;
    }
  }
  if (ops.length) {
    try {
      await Attendance.bulkWrite(ops, { ordered: false });
    } catch (err) {
      // A concurrent submission may have inserted the same rows; the unique index prevents duplicates.
      if (err.code !== 11000 && !err.writeErrors?.every((e) => e.code === 11000)) throw err;
      summary.duplicatesIgnored = err.writeErrors?.length ?? 1;
    }
  }
  if (summary.updated) {
    await audit(req, { action: 'attendance_correction', entity: 'Attendance', summary: `batch=${batch} date=${date} session=${sessionKey}`, changes: { updated: summary.updated, reason } });
  }
  if (absentStudents.length) {
    const users = await StudentProfile.find({ _id: { $in: absentStudents }, user: { $exists: true } }).distinct('user');
    await notifyUsers(users, { type: 'attendance', title: 'Marked absent', message: `You were marked absent on ${date}.`, link: '/portal/my-attendance' });
  }
  ok(res, summary);
}

function rangeFilter(from, to) {
  if (!from && !to) return undefined;
  return { ...(from && { $gte: parseDay(from) }), ...(to && { $lte: parseDay(to) }) };
}

async function scopedFilter(req, { batch, student, status, from, to }) {
  const filter = {};
  if (batch) filter.batch = batch;
  if (student) filter.student = student;
  if (status) filter.status = status;
  const date = rangeFilter(from, to);
  if (date) filter.date = date;
  if (student) await assertStudentAccess(req, student);
  if (req.user.role === ROLES.ATHLETE) scopeFilter(filter, 'student', await studentIdsInScope(req));
  else scopeFilter(filter, 'batch', await batchIdsInScope(req));
  return filter;
}

export async function listAttendance(req, res) {
  const { page, limit, format, ...rest } = req.valid.query;
  const filter = await scopedFilter(req, rest);
  const populate = [{ path: 'student', select: 'firstName lastName studentCode' }, { path: 'batch', select: 'name' }, { path: 'markedBy', select: 'name' }, { path: 'history.changedBy', select: 'name' }];
  if (format === 'csv') {
    const rows = await Attendance.find(filter).sort({ date: -1 }).limit(20000).populate(populate).lean();
    return sendCSV(res, 'attendance.csv', rows, [
      { label: 'Date', value: 'date' }, { label: 'Batch', value: (r) => r.batch?.name }, { label: 'Session', value: 'sessionKey' },
      { label: 'Student code', value: (r) => r.student?.studentCode }, { label: 'Student', value: (r) => `${r.student?.firstName ?? ''} ${r.student?.lastName ?? ''}`.trim() },
      { label: 'Status', value: 'status' }, { label: 'Note', value: 'note' }, { label: 'Marked by', value: (r) => r.markedBy?.name }, { label: 'Corrections', value: (r) => r.history?.length ?? 0 },
    ]);
  }
  const result = await paginate(Attendance, filter, { page, limit, sort: { date: -1, _id: 1 }, populate });
  ok(res, result.items, result.meta);
}

/** Per-student totals and attendance percentage (late counts as attended). */
export async function attendanceSummary(req, res) {
  const { format, ...rest } = req.valid.query;
  const filter = await scopedFilter(req, rest);
  const match = { ...filter };
  for (const k of ['batch', 'student']) if (typeof match[k] === 'string') match[k] = new mongoose.Types.ObjectId(match[k]);
  const rows = await Attendance.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$student',
        total: { $sum: 1 },
        present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
        late: { $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] } },
        absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
        excused: { $sum: { $cond: [{ $eq: ['$status', 'excused'] }, 1, 0] } },
      },
    },
    { $lookup: { from: 'studentprofiles', localField: '_id', foreignField: '_id', as: 's', pipeline: [{ $project: { firstName: 1, lastName: 1, studentCode: 1 } }] } },
    { $unwind: '$s' },
    {
      $project: {
        _id: 0, student: '$s', total: 1, present: 1, late: 1, absent: 1, excused: 1,
        // Excused sessions are excluded from the denominator.
        percentage: {
          $cond: [{ $gt: [{ $subtract: ['$total', '$excused'] }, 0] }, { $round: [{ $multiply: [{ $divide: [{ $add: ['$present', '$late'] }, { $subtract: ['$total', '$excused'] }] }, 100] }, 1] }, null],
        },
      },
    },
    { $sort: { 'student.firstName': 1 } },
  ]);
  if (format === 'csv') {
    return sendCSV(res, 'attendance-summary.csv', rows, [
      { label: 'Code', value: (r) => r.student.studentCode }, { label: 'Student', value: (r) => `${r.student.firstName} ${r.student.lastName ?? ''}`.trim() },
      { label: 'Sessions', value: 'total' }, { label: 'Present', value: 'present' }, { label: 'Late', value: 'late' }, { label: 'Absent', value: 'absent' }, { label: 'Excused', value: 'excused' }, { label: 'Attendance %', value: 'percentage' },
    ]);
  }
  ok(res, rows);
}
