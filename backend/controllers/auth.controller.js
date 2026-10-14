import bcrypt from 'bcryptjs';
import { User, StudentProfile, CoachProfile } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { ok } from '../utils/respond.js';
import { setAuthCookie, clearAuthCookie } from '../services/auth.service.js';
import { audit } from '../services/audit.service.js';

// Used to keep response timing similar whether or not the account exists.
const DUMMY_HASH = bcrypt.hashSync('timing-safe-dummy-password', 12);

async function sessionPayload(user) {
  const [student, coach] = await Promise.all([
    user.role === 'athlete' ? StudentProfile.findOne({ user: user._id }).select('_id firstName lastName').lean() : null,
    ['coach', 'senior_coach'].includes(user.role) ? CoachProfile.findOne({ user: user._id }).select('_id').lean() : null,
  ]);
  return {
    id: user._id,
    name: user.name,
    username: user.username,
    email: user.email,
    role: user.role,
    mustChangePassword: user.mustChangePassword,
    studentId: student?._id ?? null,
    coachProfileId: coach?._id ?? null,
  };
}

export async function login(req, res) {
  const { identifier, password } = req.valid.body;
  const user = await User.findOne(identifier.includes('@') ? { email: identifier } : { username: identifier }).select('+passwordHash +tokenVersion');
  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) throw ApiError.unauthorized('Invalid username or password');
  if (!user.isActive) throw ApiError.forbidden('This account has been deactivated. Please contact the academy.');
  user.lastLoginAt = new Date();
  await user.save();
  setAuthCookie(res, user);
  req.user = user;
  await audit(req, { action: 'login', entity: 'User', entityId: user._id });
  ok(res, await sessionPayload(user));
}

export async function logout(_req, res) {
  clearAuthCookie(res);
  ok(res, { loggedOut: true });
}

export async function logoutAll(req, res) {
  await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } });
  clearAuthCookie(res);
  ok(res, { loggedOut: true });
}

/** Current session or null — lets the website check login state without a 401. */
export async function session(req, res) {
  if (!req.user) return ok(res, null);
  const user = await User.findById(req.user._id).lean();
  ok(res, await sessionPayload(user));
}

export async function me(req, res) {
  const user = await User.findById(req.user._id).lean();
  ok(res, await sessionPayload(user));
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.valid.body;
  const user = await User.findById(req.user._id).select('+passwordHash +tokenVersion');
  if (!(await user.verifyPassword(currentPassword))) throw ApiError.badRequest('Current password is incorrect');
  if (currentPassword === newPassword) throw ApiError.badRequest('New password must be different');
  await user.setPassword(newPassword);
  user.mustChangePassword = false;
  user.tokenVersion += 1; // signs out other sessions
  await user.save();
  setAuthCookie(res, user);
  await audit(req, { action: 'change_password', entity: 'User', entityId: user._id });
  ok(res, await sessionPayload(user));
}
