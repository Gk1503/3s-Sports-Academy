import { Match, StudentProfile, Tournament } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { ok, created, noContent } from '../utils/respond.js';
import { paginate, searchRegex } from '../utils/pagination.js';
import { parseDay, todayUTC } from '../utils/dates.js';
import { ROLES } from '../utils/roles.js';
import { audit } from '../services/audit.service.js';
import { assertStudentAccess, ownStudent } from '../services/access.service.js';
import { notifyUsers } from '../services/notification.service.js';

export async function listMatches(req, res) {
  const { page, limit, q, status, tournament, student, when, from, to } = req.valid.query;
  const filter = {};
  if (status) filter.status = status;
  if (tournament) filter.tournament = tournament;
  if (q) filter.$or = [{ title: searchRegex(q) }, { opponent: searchRegex(q) }, { venue: searchRegex(q) }];
  if (when === 'upcoming') filter.date = { $gte: todayUTC() };
  if (when === 'past') filter.date = { $lt: todayUTC() };
  if (from || to) filter.date = { ...(filter.date || {}), ...(from && { $gte: parseDay(from) }), ...(to && { $lte: parseDay(to) }) };
  let select;
  if (req.user.role === ROLES.ATHLETE) {
    const me = await ownStudent(req);
    filter['squad.student'] = me ? me._id : { $in: [] };
    select = '-internalNotes';
  } else if (student) {
    await assertStudentAccess(req, student);
    filter['squad.student'] = student;
  }
  const result = await paginate(Match, filter, {
    page, limit, select, sort: { date: when === 'upcoming' ? 1 : -1 },
    populate: [{ path: 'tournament', select: 'name' }, { path: 'squad.student', select: 'firstName lastName studentCode' }],
  });
  ok(res, result.items, result.meta);
}

export async function getMatch(req, res) {
  const m = await Match.findById(req.valid.params.id).populate('tournament', 'name').populate('squad.student', 'firstName lastName studentCode').populate('createdBy', 'name').lean();
  if (!m) throw ApiError.notFound('Match not found');
  if (req.user.role === ROLES.ATHLETE) {
    const me = await ownStudent(req);
    if (!me || !m.squad.some((s) => String(s.student?._id) === String(me._id))) throw ApiError.notFound('Match not found');
    delete m.internalNotes;
  }
  ok(res, m);
}

async function validateRefs(body) {
  if (body.tournament && !(await Tournament.exists({ _id: body.tournament }))) throw ApiError.badRequest('Tournament not found');
  if (body.squad?.length) {
    const ids = [...new Set(body.squad.map((s) => s.student))];
    if (ids.length !== body.squad.length) throw ApiError.badRequest('A player appears twice in the squad');
    const count = await StudentProfile.countDocuments({ _id: { $in: ids } });
    if (count !== ids.length) throw ApiError.badRequest('One or more squad players were not found');
  }
}

async function notifySquad(match, studentIds, title) {
  const users = await StudentProfile.find({ _id: { $in: studentIds }, user: { $exists: true } }).distinct('user');
  await notifyUsers(users, { type: 'match', title, message: `${match.title} · ${match.date.toISOString().slice(0, 10)}${match.venue ? ` · ${match.venue}` : ''}`, link: '/portal/my-matches' });
}

export async function createMatch(req, res) {
  const body = { ...req.valid.body };
  await validateRefs(body);
  if (body.tournament === null) delete body.tournament;
  const match = await Match.create({ ...body, createdBy: req.user._id });
  if (match.squad.length) await notifySquad(match, match.squad.map((s) => s.student), 'You have been selected for a match');
  await audit(req, { action: 'create', entity: 'Match', entityId: match._id });
  created(res, match);
}

export async function updateMatch(req, res) {
  const match = await Match.findById(req.valid.params.id);
  if (!match) throw ApiError.notFound('Match not found');
  const body = { ...req.valid.body };
  await validateRefs(body);
  if (body.tournament === null) body.tournament = undefined;
  const before = new Set(match.squad.map((s) => String(s.student)));
  match.set(body);
  if (match.status !== 'completed' && body.resultPublished) throw ApiError.badRequest('Results can only be published for completed matches');
  await match.save();
  const added = match.squad.map((s) => String(s.student)).filter((id) => !before.has(id));
  if (added.length) await notifySquad(match, added, 'You have been selected for a match');
  await audit(req, { action: 'update', entity: 'Match', entityId: match._id, changes: Object.keys(body) });
  ok(res, match);
}

export async function deleteMatch(req, res) {
  const m = await Match.findByIdAndDelete(req.valid.params.id);
  if (!m) throw ApiError.notFound('Match not found');
  await audit(req, { action: 'delete', entity: 'Match', entityId: m._id });
  noContent(res);
}
