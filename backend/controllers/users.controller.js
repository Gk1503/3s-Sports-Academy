import { User } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { ok, created } from '../utils/respond.js';
import { buildSort, paginate, searchRegex } from '../utils/pagination.js';
import { generateTempPassword } from '../utils/password.js';
import { audit } from '../services/audit.service.js';

export async function listUsers(req, res) {
  const { page, limit, sort, q, role, isActive } = req.valid.query;
  const filter = {};
  if (role) filter.role = role;
  if (isActive !== undefined) filter.isActive = isActive;
  if (q) filter.$or = [{ name: searchRegex(q) }, { username: searchRegex(q) }, { email: searchRegex(q) }];
  const result = await paginate(User, filter, { page, limit, sort: buildSort(sort, ['name', 'createdAt', 'role', 'lastLoginAt']) });
  ok(res, result.items, result.meta);
}

/** Creates a login. Returns a one-time temporary password if none was supplied. */
export async function createAccount({ name, email, username, role, password }) {
  const tempPassword = password ? null : generateTempPassword();
  const user = new User({ name, email, username, role, mustChangePassword: !password });
  await user.setPassword(password || tempPassword);
  await user.save();
  return { user, tempPassword };
}

export async function createUser(req, res) {
  const { user, tempPassword } = await createAccount(req.valid.body);
  await audit(req, { action: 'create', entity: 'User', entityId: user._id, summary: `role=${user.role}` });
  created(res, { user: user.toJSON(), tempPassword });
}

async function assertNotLastAdmin(target, nextRole, nextActive) {
  const losingAdmin = target.role === 'admin' && (nextRole !== 'admin' || nextActive === false);
  if (!losingAdmin) return;
  const admins = await User.countDocuments({ role: 'admin', isActive: true, _id: { $ne: target._id } });
  if (admins === 0) throw ApiError.badRequest('At least one active administrator is required');
}

export async function updateUser(req, res) {
  const user = await User.findById(req.valid.params.id).select('+tokenVersion');
  if (!user) throw ApiError.notFound('User not found');
  const { role, isActive } = req.valid.body;
  if (String(user._id) === req.user.id && (isActive === false || (role && role !== user.role))) {
    throw ApiError.badRequest('You cannot change your own role or deactivate your own account');
  }
  await assertNotLastAdmin(user, role ?? user.role, isActive ?? user.isActive);
  const roleChanged = role && role !== user.role;
  user.set(req.valid.body);
  if (roleChanged || isActive === false) user.tokenVersion += 1; // force re-login with new permissions
  await user.save();
  await audit(req, { action: 'update', entity: 'User', entityId: user._id, changes: req.valid.body });
  ok(res, user);
}

export async function resetPassword(req, res) {
  const user = await User.findById(req.valid.params.id).select('+passwordHash +tokenVersion');
  if (!user) throw ApiError.notFound('User not found');
  const tempPassword = generateTempPassword();
  await user.setPassword(tempPassword);
  user.mustChangePassword = true;
  user.tokenVersion += 1;
  await user.save();
  await audit(req, { action: 'reset_password', entity: 'User', entityId: user._id });
  ok(res, { tempPassword });
}
