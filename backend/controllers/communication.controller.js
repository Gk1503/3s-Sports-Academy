import { Announcement, Notification, AuditLog } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { ok, created, noContent } from '../utils/respond.js';
import { paginate, searchRegex } from '../utils/pagination.js';
import { audit } from '../services/audit.service.js';
import { resolveAudience, notifyUsers } from '../services/notification.service.js';
import { batchIdsInScope } from '../services/access.service.js';

// ---------- Announcements ----------
export async function listAnnouncements(req, res) {
  const { page, limit, q } = req.valid.query;
  const filter = q ? { $or: [{ title: searchRegex(q) }, { body: searchRegex(q) }] } : {};
  const result = await paginate(Announcement, filter, { page, limit, sort: { pinned: -1, publishAt: -1 }, populate: [{ path: 'createdBy', select: 'name' }, { path: 'audience.batches', select: 'name' }] });
  ok(res, result.items, result.meta);
}

/** Announcements visible to the signed-in user (role + batch targeting). */
export async function feed(req, res) {
  const now = new Date();
  const batches = (await batchIdsInScope(req)) ?? [];
  const filter = {
    publishAt: { $lte: now },
    $and: [
      { $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] },
      { $or: [{ 'audience.roles': { $size: 0 } }, { 'audience.roles': req.user.role }] },
      req.user.role === 'admin' ? {} : { $or: [{ 'audience.batches': { $size: 0 } }, { 'audience.batches': { $in: batches } }] },
    ],
  };
  ok(res, await Announcement.find(filter).sort({ pinned: -1, publishAt: -1 }).limit(30).select('title body publishAt pinned').lean());
}

export async function createAnnouncement(req, res) {
  const { notify, ...data } = req.valid.body;
  const a = await Announcement.create({ ...data, createdBy: req.user._id });
  if (notify && a.publishAt <= new Date()) {
    const users = (await resolveAudience(a.audience)).filter((u) => String(u) !== req.user.id);
    await notifyUsers(users, { type: 'announcement', title: a.title, message: a.body.slice(0, 200), link: '/portal/announcements' });
  }
  await audit(req, { action: 'create', entity: 'Announcement', entityId: a._id });
  created(res, a);
}

export async function updateAnnouncement(req, res) {
  const { notify: _n, ...data } = req.valid.body;
  const a = await Announcement.findByIdAndUpdate(req.valid.params.id, data, { returnDocument: 'after', runValidators: true });
  if (!a) throw ApiError.notFound('Announcement not found');
  await audit(req, { action: 'update', entity: 'Announcement', entityId: a._id });
  ok(res, a);
}

export async function deleteAnnouncement(req, res) {
  const a = await Announcement.findByIdAndDelete(req.valid.params.id);
  if (!a) throw ApiError.notFound('Announcement not found');
  await audit(req, { action: 'delete', entity: 'Announcement', entityId: a._id });
  noContent(res);
}

// ---------- Notifications (always scoped to the current user) ----------
export async function myNotifications(req, res) {
  const { page, limit, unread } = req.valid.query;
  const filter = { recipient: req.user._id, ...(unread && { readAt: null }) };
  const [result, unreadCount] = await Promise.all([
    paginate(Notification, filter, { page, limit, sort: { createdAt: -1 } }),
    Notification.countDocuments({ recipient: req.user._id, readAt: null }),
  ]);
  ok(res, result.items, { ...result.meta, unread: unreadCount });
}

export async function unreadCount(req, res) {
  ok(res, { unread: await Notification.countDocuments({ recipient: req.user._id, readAt: null }) });
}

export async function markRead(req, res) {
  const n = await Notification.findOneAndUpdate({ _id: req.valid.params.id, recipient: req.user._id }, { readAt: new Date() }, { returnDocument: 'after' });
  if (!n) throw ApiError.notFound('Notification not found');
  ok(res, n);
}

export async function markAllRead(req, res) {
  const r = await Notification.updateMany({ recipient: req.user._id, readAt: null }, { readAt: new Date() });
  ok(res, { updated: r.modifiedCount });
}

// ---------- Audit log (admin) ----------
export async function listAuditLogs(req, res) {
  const { page, limit, entity, action } = req.valid.query;
  const filter = { ...(entity && { entity }), ...(action && { action }) };
  const result = await paginate(AuditLog, filter, { page, limit, sort: { createdAt: -1 }, populate: { path: 'actor', select: 'name role' } });
  ok(res, result.items, result.meta);
}
