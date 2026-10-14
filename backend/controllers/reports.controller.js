import mongoose from 'mongoose';
import {
  StudentProfile, Attendance, FeeAssignment, PaymentTransaction, Batch, BatchEnrollment, User, TrainingSession, PerformanceRecord, Match, Enquiry, AuditLog,
} from '../models/index.js';
import { ok } from '../utils/respond.js';
import { parseDay, addDays, todayUTC, WEEKDAYS } from '../utils/dates.js';
import { sendCSV } from '../utils/csv.js';
import { toRupees } from '../utils/money.js';
import { ROLES } from '../utils/roles.js';
import { ApiError } from '../utils/ApiError.js';
import { batchIdsInScope, studentIdsInScope, coachIdsInScope, ownStudent } from '../services/access.service.js';
import { refreshOverdue } from '../services/fee.service.js';

const oid = (v) => new mongoose.Types.ObjectId(String(v));

function dateRange({ from, to }, fallbackDays = 180) {
  const end = to ? addDays(parseDay(to), 1) : addDays(todayUTC(), 1);
  const start = from ? parseDay(from) : addDays(end, -fallbackDays);
  return { start, end };
}

const month = (field) => ({ $dateToString: { format: '%Y-%m', date: field } });

async function scopeMatch(req, field) {
  const ids = field === 'batch' ? await batchIdsInScope(req) : await studentIdsInScope(req);
  return ids === null ? {} : { [field]: { $in: ids.map(oid) } };
}

const adminOnly = (req) => {
  if (req.user.role !== ROLES.ADMIN) throw ApiError.forbidden();
};

// ---------- Reports ----------
export async function enrollmentReport(req, res) {
  const { start, end } = dateRange(req.valid.query, 365);
  const scope = await scopeMatch(req, '_id');
  const [byMonth, byStatus, byProgram] = await Promise.all([
    StudentProfile.aggregate([{ $match: { ...scope, enrollmentDate: { $gte: start, $lt: end } } }, { $group: { _id: month('$enrollmentDate'), count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    StudentProfile.aggregate([{ $match: scope }, { $group: { _id: '$status', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    StudentProfile.aggregate([
      { $match: { ...scope, status: 'active' } },
      { $group: { _id: '$program', count: { $sum: 1 } } },
      { $lookup: { from: 'programs', localField: '_id', foreignField: '_id', as: 'p' } },
      { $project: { _id: 0, program: { $ifNull: [{ $first: '$p.title' }, 'Unassigned'] }, count: 1 } },
      { $sort: { count: -1 } },
    ]),
  ]);
  if (req.valid.query.format === 'csv') return sendCSV(res, 'enrollment.csv', byMonth, [{ label: 'Month', value: '_id' }, { label: 'New students', value: 'count' }]);
  ok(res, { byMonth: byMonth.map((r) => ({ month: r._id, count: r.count })), byStatus: byStatus.map((r) => ({ status: r._id, count: r.count })), byProgram });
}

export async function attendanceReport(req, res) {
  const { start, end } = dateRange(req.valid.query, 30);
  const match = { ...(await scopeMatch(req, 'batch')), date: { $gte: start, $lt: end } };
  if (req.valid.query.batch) match.batch = match.batch ? { $in: match.batch.$in.filter((b) => String(b) === req.valid.query.batch) } : oid(req.valid.query.batch);
  const rate = { $round: [{ $multiply: [{ $divide: ['$attended', { $max: [{ $subtract: ['$total', '$excused'] }, 1] }] }, 100] }, 1] };
  const groupCounts = {
    total: { $sum: 1 },
    attended: { $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] } },
    absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
    excused: { $sum: { $cond: [{ $eq: ['$status', 'excused'] }, 1, 0] } },
  };
  const [trend, byBatch] = await Promise.all([
    Attendance.aggregate([{ $match: match }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }, ...groupCounts } }, { $addFields: { rate } }, { $sort: { _id: 1 } }]),
    Attendance.aggregate([
      { $match: match },
      { $group: { _id: '$batch', ...groupCounts } },
      { $addFields: { rate } },
      { $lookup: { from: 'batches', localField: '_id', foreignField: '_id', as: 'b' } },
      { $project: { _id: 0, batchId: '$_id', batch: { $first: '$b.name' }, total: 1, attended: 1, absent: 1, excused: 1, rate: 1 } },
      { $sort: { rate: 1 } },
    ]),
  ]);
  if (req.valid.query.format === 'csv') {
    return sendCSV(res, 'attendance-by-batch.csv', byBatch, [{ label: 'Batch', value: 'batch' }, { label: 'Records', value: 'total' }, { label: 'Attended', value: 'attended' }, { label: 'Absent', value: 'absent' }, { label: 'Excused', value: 'excused' }, { label: 'Rate %', value: 'rate' }]);
  }
  ok(res, { trend: trend.map((t) => ({ date: t._id, rate: t.rate, total: t.total, absent: t.absent })), byBatch });
}

export async function feeReport(req, res) {
  adminOnly(req);
  await refreshOverdue();
  const { start, end } = dateRange(req.valid.query, 365);
  const [collection, outstanding] = await Promise.all([
    PaymentTransaction.aggregate([
      { $match: { paidAt: { $gte: start, $lt: end } } },
      {
        $group: {
          _id: month('$paidAt'),
          collected: { $sum: { $cond: [{ $and: [{ $eq: ['$type', 'payment'] }, { $not: ['$reversed'] }] }, '$amount', 0] } },
          refunded: { $sum: { $cond: [{ $and: [{ $eq: ['$type', 'refund'] }, { $not: ['$reversed'] }] }, '$amount', 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    FeeAssignment.find({ status: { $in: ['pending', 'partially_paid', 'overdue'] } })
      .populate('student', 'firstName lastName studentCode guardian').sort({ dueDate: 1 }).limit(1000).lean(),
  ]);
  const outstandingRows = outstanding.map((a) => ({
    _id: a._id, student: a.student, title: a.title, dueDate: a.dueDate, status: a.status, balance: a.amountDue - a.discount - a.amountPaid,
  }));
  if (req.valid.query.format === 'csv') {
    return sendCSV(res, 'outstanding-fees.csv', outstandingRows, [
      { label: 'Student code', value: (r) => r.student?.studentCode }, { label: 'Student', value: (r) => `${r.student?.firstName ?? ''} ${r.student?.lastName ?? ''}`.trim() },
      { label: 'Guardian phone', value: (r) => r.student?.guardian?.phone }, { label: 'Fee', value: 'title' }, { label: 'Due', value: 'dueDate' }, { label: 'Status', value: 'status' }, { label: 'Balance (₹)', value: (r) => toRupees(r.balance) },
    ]);
  }
  ok(res, { collection: collection.map((c) => ({ month: c._id, collected: c.collected, refunded: c.refunded, net: c.collected - c.refunded })), outstanding: outstandingRows });
}

export async function coachActivityReport(req, res) {
  const { start, end } = dateRange(req.valid.query, 30);
  const scope = req.user.role === ROLES.ADMIN ? null : await coachIdsInScope(req);
  const coaches = await User.find({ role: { $in: [ROLES.COACH, ROLES.SENIOR_COACH] }, ...(scope && { _id: { $in: scope } }) }).select('name role isActive').lean();
  const ids = coaches.map((c) => c._id);
  const [att, sessions, perf, batches] = await Promise.all([
    Attendance.aggregate([{ $match: { markedBy: { $in: ids }, createdAt: { $gte: start, $lt: end } } }, { $group: { _id: '$markedBy', n: { $sum: 1 }, days: { $addToSet: '$date' } } }]),
    TrainingSession.aggregate([{ $match: { coach: { $in: ids }, date: { $gte: start, $lt: end } } }, { $group: { _id: '$coach', n: { $sum: 1 }, completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } } } }]),
    PerformanceRecord.aggregate([{ $match: { recordedBy: { $in: ids }, createdAt: { $gte: start, $lt: end } } }, { $group: { _id: '$recordedBy', n: { $sum: 1 } } }]),
    Batch.aggregate([{ $match: { coach: { $in: ids }, status: 'active' } }, { $group: { _id: '$coach', n: { $sum: 1 } } }]),
  ]);
  const m = (arr) => new Map(arr.map((x) => [String(x._id), x]));
  const [a, s, p, b] = [m(att), m(sessions), m(perf), m(batches)];
  const rows = coaches.map((c) => {
    const k = String(c._id);
    return { coachId: c._id, name: c.name, role: c.role, isActive: c.isActive, activeBatches: b.get(k)?.n || 0, attendanceRecords: a.get(k)?.n || 0, attendanceDays: a.get(k)?.days.length || 0, sessions: s.get(k)?.n || 0, sessionsCompleted: s.get(k)?.completed || 0, performanceRecords: p.get(k)?.n || 0 };
  });
  if (req.valid.query.format === 'csv') {
    return sendCSV(res, 'coach-activity.csv', rows, [{ label: 'Coach', value: 'name' }, { label: 'Role', value: 'role' }, { label: 'Active batches', value: 'activeBatches' }, { label: 'Attendance records', value: 'attendanceRecords' }, { label: 'Days marked', value: 'attendanceDays' }, { label: 'Sessions', value: 'sessions' }, { label: 'Completed', value: 'sessionsCompleted' }, { label: 'Performance records', value: 'performanceRecords' }]);
  }
  ok(res, rows);
}

export async function batchUtilizationReport(req, res) {
  const scope = await batchIdsInScope(req);
  const batches = await Batch.find({ status: { $in: ['active', 'upcoming', 'paused'] }, ...(scope && { _id: { $in: scope } }) }).populate('coach', 'name').populate('program', 'title').lean();
  const counts = await BatchEnrollment.aggregate([{ $match: { batch: { $in: batches.map((b) => b._id) }, status: 'active' } }, { $group: { _id: '$batch', n: { $sum: 1 } } }]);
  const map = new Map(counts.map((c) => [String(c._id), c.n]));
  const rows = batches.map((b) => {
    const enrolled = map.get(String(b._id)) || 0;
    return { batchId: b._id, name: b.name, coach: b.coach?.name, program: b.program?.title, status: b.status, capacity: b.capacity, enrolled, utilization: Math.round((enrolled / b.capacity) * 1000) / 10 };
  }).sort((x, y) => y.utilization - x.utilization);
  if (req.valid.query.format === 'csv') {
    return sendCSV(res, 'batch-utilization.csv', rows, [{ label: 'Batch', value: 'name' }, { label: 'Program', value: 'program' }, { label: 'Coach', value: 'coach' }, { label: 'Status', value: 'status' }, { label: 'Enrolled', value: 'enrolled' }, { label: 'Capacity', value: 'capacity' }, { label: 'Utilization %', value: 'utilization' }]);
  }
  ok(res, rows);
}

export async function performanceReport(req, res) {
  const { start, end } = dateRange(req.valid.query, 180);
  const match = { ...(await scopeMatch(req, 'student')), date: { $gte: start, $lt: end } };
  const [byCategory, byMonth, topRecorded] = await Promise.all([
    PerformanceRecord.aggregate([{ $match: match }, { $group: { _id: '$category', count: { $sum: 1 }, students: { $addToSet: '$student' } } }, { $project: { _id: 0, category: '$_id', count: 1, students: { $size: '$students' } } }]),
    PerformanceRecord.aggregate([{ $match: match }, { $group: { _id: { m: month('$date'), c: '$category' }, count: { $sum: 1 } } }, { $sort: { '_id.m': 1 } }]),
    PerformanceRecord.aggregate([
      { $match: match },
      { $group: { _id: '$student', records: { $sum: 1 }, last: { $max: '$date' } } },
      { $sort: { records: -1 } },
      { $limit: 50 },
      { $lookup: { from: 'studentprofiles', localField: '_id', foreignField: '_id', as: 's', pipeline: [{ $project: { firstName: 1, lastName: 1, studentCode: 1 } }] } },
      { $project: { _id: 0, student: { $first: '$s' }, records: 1, last: 1 } },
    ]),
  ]);
  const months = {};
  for (const r of byMonth) months[r._id.m] = { month: r._id.m, ...(months[r._id.m] || {}), [r._id.c]: r.count };
  if (req.valid.query.format === 'csv') {
    return sendCSV(res, 'performance-records.csv', topRecorded, [{ label: 'Code', value: (r) => r.student?.studentCode }, { label: 'Student', value: (r) => `${r.student?.firstName ?? ''} ${r.student?.lastName ?? ''}`.trim() }, { label: 'Records', value: 'records' }, { label: 'Last recorded', value: 'last' }]);
  }
  ok(res, { byCategory, byMonth: Object.values(months), students: topRecorded });
}

export async function matchParticipationReport(req, res) {
  const { start, end } = dateRange(req.valid.query, 365);
  const scope = await studentIdsInScope(req);
  const rows = await Match.aggregate([
    { $match: { date: { $gte: start, $lt: end }, status: { $ne: 'cancelled' } } },
    { $unwind: '$squad' },
    ...(scope ? [{ $match: { 'squad.student': { $in: scope.map(oid) } } }] : []),
    { $group: { _id: '$squad.student', matches: { $sum: 1 }, won: { $sum: { $cond: [{ $eq: ['$result.outcome', 'won'] }, 1, 0] } }, captained: { $sum: { $cond: ['$squad.isCaptain', 1, 0] } }, last: { $max: '$date' } } },
    { $sort: { matches: -1 } },
    { $lookup: { from: 'studentprofiles', localField: '_id', foreignField: '_id', as: 's', pipeline: [{ $project: { firstName: 1, lastName: 1, studentCode: 1 } }] } },
    { $project: { _id: 0, student: { $first: '$s' }, matches: 1, won: 1, captained: 1, last: 1 } },
  ]);
  if (req.valid.query.format === 'csv') {
    return sendCSV(res, 'match-participation.csv', rows, [{ label: 'Code', value: (r) => r.student?.studentCode }, { label: 'Student', value: (r) => `${r.student?.firstName ?? ''} ${r.student?.lastName ?? ''}`.trim() }, { label: 'Matches', value: 'matches' }, { label: 'Won', value: 'won' }, { label: 'Captained', value: 'captained' }, { label: 'Last match', value: 'last' }]);
  }
  ok(res, rows);
}

// ---------- Dashboards ----------
async function adminDashboard() {
  await refreshOverdue();
  const today = todayUTC();
  const yearAgo = addDays(today, -365);
  const sixMonths = addDays(today, -183);
  const [students, coaches, batches, todayAtt, pendingEnquiries, fees, upcomingMatches, enrollment, attendanceTrend, feeTrend, programMix, perfTrend, recent] = await Promise.all([
    StudentProfile.countDocuments({ status: 'active' }),
    User.countDocuments({ role: { $in: [ROLES.COACH, ROLES.SENIOR_COACH] }, isActive: true }),
    Batch.countDocuments({ status: 'active' }),
    Attendance.aggregate([{ $match: { date: today } }, { $group: { _id: null, total: { $sum: 1 }, attended: { $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] } } } }]),
    Enquiry.countDocuments({ status: { $in: ['new', 'follow_up'] } }),
    FeeAssignment.aggregate([{ $match: { status: { $in: ['pending', 'partially_paid', 'overdue'] } } }, { $group: { _id: null, count: { $sum: 1 }, amount: { $sum: { $subtract: [{ $subtract: ['$amountDue', '$discount'] }, '$amountPaid'] } }, overdue: { $sum: { $cond: [{ $eq: ['$status', 'overdue'] }, 1, 0] } } } }]),
    Match.countDocuments({ status: 'scheduled', date: { $gte: today } }),
    StudentProfile.aggregate([{ $match: { enrollmentDate: { $gte: yearAgo } } }, { $group: { _id: month('$enrollmentDate'), count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    Attendance.aggregate([
      { $match: { date: { $gte: addDays(today, -29) } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }, total: { $sum: 1 }, attended: { $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] } }, excused: { $sum: { $cond: [{ $eq: ['$status', 'excused'] }, 1, 0] } } } },
      { $project: { rate: { $round: [{ $multiply: [{ $divide: ['$attended', { $max: [{ $subtract: ['$total', '$excused'] }, 1] }] }, 100] }, 1] } } },
      { $sort: { _id: 1 } },
    ]),
    PaymentTransaction.aggregate([
      { $match: { paidAt: { $gte: sixMonths }, reversed: false, type: { $in: ['payment', 'refund'] } } },
      { $group: { _id: month('$paidAt'), net: { $sum: { $cond: [{ $eq: ['$type', 'payment'] }, '$amount', { $multiply: ['$amount', -1] }] } } } },
      { $sort: { _id: 1 } },
    ]),
    StudentProfile.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: '$program', count: { $sum: 1 } } },
      { $lookup: { from: 'programs', localField: '_id', foreignField: '_id', as: 'p' } },
      { $project: { _id: 0, program: { $ifNull: [{ $first: '$p.title' }, 'Unassigned'] }, count: 1 } },
      { $sort: { count: -1 } },
    ]),
    PerformanceRecord.aggregate([{ $match: { date: { $gte: sixMonths } } }, { $group: { _id: month('$date'), records: { $sum: 1 }, students: { $addToSet: '$student' } } }, { $project: { records: 1, students: { $size: '$students' } } }, { $sort: { _id: 1 } }]),
    AuditLog.find({ action: { $nin: ['login'] } }).sort({ createdAt: -1 }).limit(8).populate('actor', 'name').lean(),
  ]);
  const t = todayAtt[0];
  return {
    cards: {
      totalStudents: students,
      activeCoaches: coaches,
      activeBatches: batches,
      todayAttendance: t ? { marked: t.total, rate: Math.round((t.attended / t.total) * 1000) / 10 } : { marked: 0, rate: null },
      pendingEnquiries,
      pendingFees: { count: fees[0]?.count || 0, amount: fees[0]?.amount || 0, overdue: fees[0]?.overdue || 0 },
      upcomingMatches,
    },
    charts: {
      enrollment: enrollment.map((e) => ({ month: e._id, count: e.count })),
      attendance: attendanceTrend.map((a) => ({ date: a._id, rate: a.rate })),
      fees: feeTrend.map((f) => ({ month: f._id, net: f.net })),
      programs: programMix,
      performance: perfTrend.map((p) => ({ month: p._id, records: p.records, students: p.students })),
    },
    recentActivity: recent.map((r) => ({ _id: r._id, actor: r.actor?.name, action: r.action, entity: r.entity, summary: r.summary, at: r.createdAt })),
  };
}

async function coachDashboard(req) {
  const today = todayUTC();
  const batchIds = await batchIdsInScope(req);
  const weekday = WEEKDAYS[new Date().getDay()];
  const [batches, todaySessions, markedToday, upcomingMatches, students] = await Promise.all([
    Batch.find({ _id: { $in: batchIds }, status: 'active' }).select('name days startTime endTime location capacity coach').populate('coach', 'name').sort({ startTime: 1 }).lean(),
    TrainingSession.find({ batch: { $in: batchIds }, date: today }).populate('batch', 'name').sort({ startTime: 1 }).lean(),
    Attendance.distinct('batch', { batch: { $in: batchIds }, date: today }),
    Match.find({ status: 'scheduled', date: { $gte: today } }).sort({ date: 1 }).limit(5).select('title date venue opponent').lean(),
    studentIdsInScope(req),
  ]);
  const marked = new Set(markedToday.map(String));
  const todays = batches.filter((b) => b.days?.includes(weekday));
  const attendanceRate = await Attendance.aggregate([
    { $match: { batch: { $in: batchIds }, date: { $gte: addDays(today, -29) } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }, total: { $sum: 1 }, attended: { $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] } } } },
    { $project: { rate: { $round: [{ $multiply: [{ $divide: ['$attended', '$total'] }, 100] }, 1] } } },
    { $sort: { _id: 1 } },
  ]);
  return {
    cards: { batches: batches.length, students: students.length, todaysBatches: todays.length, pendingAttendance: todays.filter((b) => !marked.has(String(b._id))).length, upcomingMatches: upcomingMatches.length },
    todaysBatches: todays.map((b) => ({ ...b, attendanceMarked: marked.has(String(b._id)) })),
    todaySessions,
    upcomingMatches,
    charts: { attendance: attendanceRate.map((a) => ({ date: a._id, rate: a.rate })) },
  };
}

async function athleteDashboard(req) {
  const me = await ownStudent(req);
  if (!me) return { linked: false };
  const today = todayUTC();
  await refreshOverdue();
  const batchIds = await batchIdsInScope(req);
  const [att, fees, matches, sessions, perfCount, batches] = await Promise.all([
    Attendance.aggregate([{ $match: { student: me._id, date: { $gte: addDays(today, -89) } } }, { $group: { _id: '$status', n: { $sum: 1 } } }]),
    FeeAssignment.find({ student: me._id, status: { $in: ['pending', 'partially_paid', 'overdue'] } }).sort({ dueDate: 1 }).lean(),
    Match.find({ 'squad.student': me._id, date: { $gte: today }, status: 'scheduled' }).select('title date venue opponent').sort({ date: 1 }).limit(5).lean(),
    TrainingSession.find({ batch: { $in: batchIds }, date: { $gte: today } }).select('-coachNotes').populate('batch', 'name').sort({ date: 1 }).limit(5).lean(),
    PerformanceRecord.countDocuments({ student: me._id }),
    Batch.find({ _id: { $in: batchIds } }).select('name days startTime endTime location').populate('coach', 'name').lean(),
  ]);
  const c = Object.fromEntries(att.map((a) => [a._id, a.n]));
  const denom = (c.present || 0) + (c.late || 0) + (c.absent || 0);
  return {
    linked: true,
    student: { _id: me._id, name: `${me.firstName} ${me.lastName || ''}`.trim(), studentCode: me.studentCode },
    attendance90d: { ...c, rate: denom ? Math.round((((c.present || 0) + (c.late || 0)) / denom) * 1000) / 10 : null },
    dueFees: fees.map((f) => ({ _id: f._id, title: f.title, dueDate: f.dueDate, status: f.status, balance: f.amountDue - f.discount - f.amountPaid })),
    upcomingMatches: matches,
    upcomingSessions: sessions,
    performanceRecords: perfCount,
    batches,
  };
}

export async function dashboard(req, res) {
  const role = req.user.role;
  if (role === ROLES.ADMIN) return ok(res, { role, ...(await adminDashboard()) });
  if (role === ROLES.ATHLETE) return ok(res, { role, ...(await athleteDashboard(req)) });
  return ok(res, { role, ...(await coachDashboard(req)) });
}
