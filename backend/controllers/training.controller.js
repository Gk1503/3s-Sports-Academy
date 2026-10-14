import { TrainingSession, BatchEnrollment, PerformanceMetric, PerformanceRecord } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { ok, created, noContent } from '../utils/respond.js';
import { paginate, searchRegex } from '../utils/pagination.js';
import { parseDay } from '../utils/dates.js';
import { ROLES } from '../utils/roles.js';
import { audit } from '../services/audit.service.js';
import { assertBatchAccess, batchIdsInScope, scopeFilter, assertStudentAccess, studentIdsInScope, canAccessBatch } from '../services/access.service.js';
import { notifyUsers, athleteUserIdsForBatches } from '../services/notification.service.js';

// ---------- Sessions ----------
export async function listSessions(req, res) {
  const { page, limit, q, batch, coach, student, status, from, to } = req.valid.query;
  const filter = {};
  if (batch) filter.batch = batch;
  if (coach) filter.coach = coach;
  if (status) filter.status = status;
  if (q) filter.title = searchRegex(q);
  if (from || to) filter.date = { ...(from && { $gte: parseDay(from) }), ...(to && { $lte: parseDay(to) }) };
  if (student) {
    await assertStudentAccess(req, student);
    filter.batch = { $in: await BatchEnrollment.find({ student }).distinct('batch') };
  }
  const scope = await batchIdsInScope(req);
  if (scope !== null) {
    const requested = filter.batch?.$in ?? (filter.batch ? [filter.batch] : null);
    filter.batch = { $in: requested ? requested.filter((b) => scope.some((s) => String(s) === String(b))) : scope };
  }
  const result = await paginate(TrainingSession, filter, {
    page, limit, sort: { date: -1, startTime: 1 },
    populate: [{ path: 'batch', select: 'name' }, { path: 'coach', select: 'name' }],
    // Athletes do not see private coach notes.
    select: req.user.role === ROLES.ATHLETE ? '-coachNotes' : undefined,
  });
  ok(res, result.items, result.meta);
}

export async function getSession(req, res) {
  const s = await TrainingSession.findById(req.valid.params.id).populate('batch', 'name').populate('coach', 'name').lean();
  if (!s || !(await canAccessBatch(req, s.batch._id))) throw ApiError.notFound('Session not found');
  if (req.user.role === ROLES.ATHLETE) delete s.coachNotes;
  ok(res, s);
}

function prep(body) {
  const d = { ...body };
  if (d.date) d.date = parseDay(d.date);
  if (d.coach === null) d.coach = undefined;
  return d;
}

export async function createSession(req, res) {
  await assertBatchAccess(req, req.valid.body.batch);
  const data = prep(req.valid.body);
  const session = await TrainingSession.create({ ...data, coach: data.coach || req.user._id, createdBy: req.user._id });
  const athletes = await athleteUserIdsForBatches([session.batch]);
  await notifyUsers(athletes, { type: 'training', title: `Training: ${session.title}`, message: `${req.valid.body.date}${session.startTime ? ` at ${session.startTime}` : ''}`, link: '/portal/my-training' });
  await audit(req, { action: 'create', entity: 'TrainingSession', entityId: session._id });
  created(res, session);
}

async function loadEditable(req) {
  const s = await TrainingSession.findById(req.valid.params.id);
  if (!s || !(await canAccessBatch(req, s.batch))) throw ApiError.notFound('Session not found');
  return s;
}

export async function updateSession(req, res) {
  const s = await loadEditable(req);
  const data = prep(req.valid.body);
  if (data.batch && String(data.batch) !== String(s.batch)) await assertBatchAccess(req, data.batch);
  s.set(data);
  await s.save();
  await audit(req, { action: 'update', entity: 'TrainingSession', entityId: s._id, changes: Object.keys(data) });
  ok(res, s);
}

export async function deleteSession(req, res) {
  const s = await loadEditable(req);
  if (req.user.role === ROLES.COACH && String(s.createdBy) !== req.user.id) throw ApiError.forbidden('Only the session creator or a senior coach can delete it');
  await s.deleteOne();
  await audit(req, { action: 'delete', entity: 'TrainingSession', entityId: s._id });
  noContent(res);
}

// ---------- Metrics ----------
export async function listMetrics(_req, res) {
  ok(res, await PerformanceMetric.find().sort({ category: 1, order: 1 }).lean());
}
export async function createMetric(req, res) {
  created(res, await PerformanceMetric.create(req.valid.body));
}
export async function updateMetric(req, res) {
  const { key: _k, ...rest } = req.valid.body; // keys are immutable once records reference them
  const m = await PerformanceMetric.findByIdAndUpdate(req.valid.params.id, rest, { returnDocument: 'after', runValidators: true });
  if (!m) throw ApiError.notFound('Metric not found');
  ok(res, m);
}

// ---------- Performance records ----------
async function validateMetrics(category, metrics) {
  if (!metrics.length) return;
  const defs = await PerformanceMetric.find({ key: { $in: metrics.map((m) => m.key) }, isActive: true }).lean();
  const map = new Map(defs.map((d) => [d.key, d]));
  for (const m of metrics) {
    const d = map.get(m.key);
    if (!d) throw ApiError.badRequest(`Unknown metric "${m.key}"`);
    if (d.category !== category) throw ApiError.badRequest(`Metric "${d.label}" belongs to ${d.category}, not ${category}`);
    if (d.min !== undefined && d.min !== null && m.value < d.min) throw ApiError.badRequest(`${d.label} must be at least ${d.min}`);
    if (d.max !== undefined && d.max !== null && m.value > d.max) throw ApiError.badRequest(`${d.label} must be at most ${d.max}`);
  }
  if (new Set(metrics.map((m) => m.key)).size !== metrics.length) throw ApiError.badRequest('Each metric can only be recorded once per entry');
}

/** Derived cricket stats computed from raw metrics. */
function derived(metrics) {
  const v = Object.fromEntries(metrics.map((m) => [m.key, m.value]));
  const out = {};
  if (v.runs !== undefined && v.ballsFaced > 0) out.strikeRate = Math.round((v.runs / v.ballsFaced) * 10000) / 100;
  if (v.runsConceded !== undefined && v.oversBowled > 0) {
    // Overs like 3.4 mean 3 overs and 4 balls.
    const balls = Math.floor(v.oversBowled) * 6 + Math.round((v.oversBowled % 1) * 10);
    if (balls > 0) out.economy = Math.round((v.runsConceded / (balls / 6)) * 100) / 100;
  }
  if (v.catchesTaken !== undefined && v.catchesAttempted > 0) out.catchSuccess = Math.round((v.catchesTaken / v.catchesAttempted) * 1000) / 10;
  return out;
}
const withDerived = (r) => ({ ...r, derived: derived(r.metrics || []) });

export async function listPerformance(req, res) {
  const { page, limit, student, batch, category, recordedBy, from, to } = req.valid.query;
  const filter = {};
  if (student) {
    await assertStudentAccess(req, student);
    filter.student = student;
  }
  if (batch) filter.batch = batch;
  if (category) filter.category = category;
  if (recordedBy) filter.recordedBy = recordedBy;
  if (from || to) filter.date = { ...(from && { $gte: parseDay(from) }), ...(to && { $lte: parseDay(to) }) };
  scopeFilter(filter, 'student', await studentIdsInScope(req));
  const result = await paginate(PerformanceRecord, filter, {
    page, limit, sort: { date: -1, _id: -1 },
    populate: [{ path: 'student', select: 'firstName lastName studentCode' }, { path: 'recordedBy', select: 'name' }, { path: 'batch', select: 'name' }, { path: 'match', select: 'title' }],
  });
  ok(res, result.items.map(withDerived), result.meta);
}

export async function createPerformance(req, res) {
  const body = req.valid.body;
  await assertStudentAccess(req, body.student);
  if (body.batch) await assertBatchAccess(req, body.batch);
  await validateMetrics(body.category, body.metrics);
  const rec = await PerformanceRecord.create({ ...body, date: parseDay(body.date), recordedBy: req.user._id, batch: body.batch || undefined, session: body.session || undefined, match: body.match || undefined });
  await audit(req, { action: 'create', entity: 'PerformanceRecord', entityId: rec._id });
  created(res, withDerived(rec.toObject()));
}

async function loadOwnRecord(req) {
  const rec = await PerformanceRecord.findById(req.valid.params.id);
  if (!rec) throw ApiError.notFound('Record not found');
  await assertStudentAccess(req, rec.student);
  // Coaches may only edit their own entries; senior coaches and admins may edit any in scope.
  if (req.user.role === ROLES.COACH && String(rec.recordedBy) !== req.user.id) throw ApiError.forbidden('You can only edit records you created');
  return rec;
}

export async function updatePerformance(req, res) {
  const rec = await loadOwnRecord(req);
  const body = { ...req.valid.body };
  if (body.student && String(body.student) !== String(rec.student)) throw ApiError.badRequest('Student cannot be changed');
  if (body.metrics) await validateMetrics(body.category || rec.category, body.metrics);
  if (body.date) body.date = parseDay(body.date);
  rec.set(body);
  await rec.save();
  await audit(req, { action: 'update', entity: 'PerformanceRecord', entityId: rec._id });
  ok(res, withDerived(rec.toObject()));
}

export async function deletePerformance(req, res) {
  const rec = await loadOwnRecord(req);
  await rec.deleteOne();
  await audit(req, { action: 'delete', entity: 'PerformanceRecord', entityId: rec._id });
  noContent(res);
}

/** Time series of metric values for charts. */
export async function progress(req, res) {
  const { student, category, from, to } = req.valid.query;
  await assertStudentAccess(req, student);
  const filter = { student };
  if (category) filter.category = category;
  if (from || to) filter.date = { ...(from && { $gte: parseDay(from) }), ...(to && { $lte: parseDay(to) }) };
  const [records, metrics] = await Promise.all([
    PerformanceRecord.find(filter).sort({ date: 1 }).limit(500).lean(),
    PerformanceMetric.find(category ? { category } : {}).sort({ order: 1 }).lean(),
  ]);
  const points = records.map((r) => ({ date: r.date, category: r.category, ...Object.fromEntries(r.metrics.map((m) => [m.key, m.value])), ...derived(r.metrics) }));
  const counts = records.reduce((acc, r) => ({ ...acc, [r.category]: (acc[r.category] || 0) + 1 }), {});
  ok(res, { points, metrics, counts });
}
