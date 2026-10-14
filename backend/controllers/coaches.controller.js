import { User, CoachProfile, Batch, BatchEnrollment, Attendance, TrainingSession, PerformanceRecord } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { ok, created } from '../utils/respond.js';
import { searchRegex } from '../utils/pagination.js';
import { parseDay, addDays } from '../utils/dates.js';
import { ROLES } from '../utils/roles.js';
import { audit } from '../services/audit.service.js';
import { createAccount } from './users.controller.js';
import { coachIdsInScope } from '../services/access.service.js';

async function scopeUserIds(req) {
  return req.user.role === ROLES.ADMIN ? null : coachIdsInScope(req);
}

export async function listCoaches(req, res) {
  const { page, limit, q, specialization, isActive, role } = req.valid.query;
  const userFilter = { role: role ? role : { $in: [ROLES.COACH, ROLES.SENIOR_COACH] } };
  if (isActive !== undefined) userFilter.isActive = isActive;
  if (q) userFilter.$or = [{ name: searchRegex(q) }, { username: searchRegex(q) }, { email: searchRegex(q) }];
  const scope = await scopeUserIds(req);
  if (scope) userFilter._id = { $in: scope };
  if (specialization) userFilter._id = { ...(userFilter._id || {}), $in: (await CoachProfile.find({ specializations: specialization }).distinct('user')).filter((id) => !scope || scope.some((s) => String(s) === String(id))) };

  const [users, total] = await Promise.all([
    User.find(userFilter).sort({ name: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    User.countDocuments(userFilter),
  ]);
  const ids = users.map((u) => u._id);
  const [profiles, batchCounts] = await Promise.all([
    CoachProfile.find({ user: { $in: ids } }).populate('supervisor', 'name').lean(),
    Batch.aggregate([
      { $match: { status: { $in: ['active', 'upcoming'] }, $or: [{ coach: { $in: ids } }, { assistantCoaches: { $in: ids } }] } },
      { $project: { coaches: { $setUnion: [['$coach'], { $ifNull: ['$assistantCoaches', []] }] } } },
      { $unwind: '$coaches' },
      { $group: { _id: '$coaches', count: { $sum: 1 } } },
    ]),
  ]);
  const pMap = new Map(profiles.map((p) => [String(p.user), p]));
  const bMap = new Map(batchCounts.map((b) => [String(b._id), b.count]));
  const items = users.map(({ passwordHash: _p, tokenVersion: _t, ...u }) => ({ ...u, profile: pMap.get(String(u._id)) || null, activeBatches: bMap.get(String(u._id)) || 0 }));
  ok(res, items, { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) });
}

export async function getCoach(req, res) {
  const { id } = req.valid.params; // user id
  const scope = await scopeUserIds(req);
  if (scope && !scope.some((s) => String(s) === id)) throw ApiError.notFound('Coach not found');
  const user = await User.findOne({ _id: id, role: { $in: [ROLES.COACH, ROLES.SENIOR_COACH] } }).lean();
  if (!user) throw ApiError.notFound('Coach not found');
  const since = addDays(new Date(), -30);
  const [profile, batches, attendanceMarked, sessions, perfRecords] = await Promise.all([
    CoachProfile.findOne({ user: id }).populate('supervisor', 'name').populate('publicProfile', 'name designation').lean(),
    Batch.find({ $or: [{ coach: id }, { assistantCoaches: id }] }).populate('program', 'title').sort({ status: 1, name: 1 }).lean(),
    Attendance.countDocuments({ markedBy: id, createdAt: { $gte: since } }),
    TrainingSession.countDocuments({ $or: [{ coach: id }, { createdBy: id }], date: { $gte: since } }),
    PerformanceRecord.countDocuments({ recordedBy: id, createdAt: { $gte: since } }),
  ]);
  const counts = await BatchEnrollment.aggregate([
    { $match: { batch: { $in: batches.map((b) => b._id) }, status: 'active' } },
    { $group: { _id: '$batch', count: { $sum: 1 } } },
  ]);
  const cMap = new Map(counts.map((c) => [String(c._id), c.count]));
  const { passwordHash: _p, tokenVersion: _t, ...safeUser } = user;
  ok(res, {
    ...safeUser,
    profile,
    batches: batches.map((b) => ({ ...b, enrolled: cMap.get(String(b._id)) || 0, isLead: String(b.coach) === id })),
    totalStudents: counts.reduce((s, c) => s + c.count, 0),
    activity: { attendanceMarked, sessions, perfRecords, periodDays: 30 },
  });
}

export async function createCoach(req, res) {
  const { name, email, username, role, ...profile } = req.valid.body;
  if (profile.supervisor && !(await User.exists({ _id: profile.supervisor, role: ROLES.SENIOR_COACH }))) throw ApiError.badRequest('Supervisor must be a senior coach');
  const { user, tempPassword } = await createAccount({ name, email, username, role });
  try {
    await CoachProfile.create({ ...profile, user: user._id, joinedOn: profile.joinedOn ? parseDay(profile.joinedOn) : undefined });
  } catch (err) {
    await User.deleteOne({ _id: user._id });
    throw err;
  }
  await audit(req, { action: 'create', entity: 'Coach', entityId: user._id });
  created(res, { id: user._id, username: user.username, tempPassword });
}

export async function updateCoach(req, res) {
  const { id } = req.valid.params;
  const user = await User.findOne({ _id: id, role: { $in: [ROLES.COACH, ROLES.SENIOR_COACH] } }).select('+tokenVersion');
  if (!user) throw ApiError.notFound('Coach not found');
  const { name, email, isActive, ...profile } = req.valid.body;
  if (profile.supervisor) {
    if (profile.supervisor === id) throw ApiError.badRequest('A coach cannot supervise themselves');
    if (!(await User.exists({ _id: profile.supervisor, role: ROLES.SENIOR_COACH }))) throw ApiError.badRequest('Supervisor must be a senior coach');
  }
  if (name) user.name = name;
  if (email !== undefined) user.email = email || undefined;
  if (isActive !== undefined && isActive !== user.isActive) {
    user.isActive = isActive;
    if (!isActive) user.tokenVersion += 1;
  }
  await user.save();
  if (profile.joinedOn) profile.joinedOn = parseDay(profile.joinedOn);
  if (profile.supervisor === null) profile.supervisor = undefined;
  if (profile.publicProfile === null) profile.publicProfile = undefined;
  if (profile.phone === '') profile.phone = undefined;
  const coach = await CoachProfile.findOneAndUpdate({ user: id }, { $set: profile }, { returnDocument: 'after', upsert: true, runValidators: true });
  await audit(req, { action: 'update', entity: 'Coach', entityId: user._id, changes: Object.keys(req.valid.body) });
  ok(res, { user, profile: coach });
}

/** Lightweight list for dropdowns. */
export async function coachOptions(_req, res) {
  const users = await User.find({ role: { $in: [ROLES.COACH, ROLES.SENIOR_COACH] }, isActive: true }).select('name role').sort({ name: 1 }).lean();
  ok(res, users);
}
