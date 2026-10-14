import crypto from 'node:crypto';
import {
  SiteSettings, Program, CoachPublicProfile, Testimonial, Facility, Event, Match, GalleryItem, Announcement, Subscriber, Enquiry, User, Tournament,
} from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { ok, created } from '../utils/respond.js';
import { buildSort, paginate, searchRegex } from '../utils/pagination.js';
import { sendCSV } from '../utils/csv.js';
import { parseDay, addDays, todayUTC } from '../utils/dates.js';
import { storeImage } from '../services/storage/index.js';
import { audit } from '../services/audit.service.js';
import { sendMail } from '../services/mail.service.js';
import { notifyUsers } from '../services/notification.service.js';
import { config } from '../config/env.js';

const PUBLIC_MATCH_FIELDS = 'title matchType tournament format date venue teamName opponent status result resultPublished';

/** Strip result details unless explicitly published. internalNotes and squad are never selected. */
export const toPublicMatch = (m) => ({ ...m, result: m.resultPublished ? m.result : undefined });

export async function getSettings(_req, res) {
  ok(res, (await SiteSettings.findById('site').lean()) || {});
}

/**
 * Section objects (hero, about, contact…) are merged one level deep so a partial update such as
 * { hero: { title } } keeps hero.image and hero.video. Leaf values (including image refs) replace whole.
 */
function toSettingsUpdate(body) {
  const out = {};
  for (const [key, value] of Object.entries(body)) {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      for (const [sub, v] of Object.entries(value)) out[`${key}.${sub}`] = v;
    } else {
      out[key] = value;
    }
  }
  return out;
}

export async function updateSettings(req, res) {
  const doc = (await SiteSettings.findById('site')) || new SiteSettings({ _id: 'site' });
  for (const [path, value] of Object.entries(toSettingsUpdate(req.valid.body))) doc.set(path, value);
  await doc.save();
  await audit(req, { action: 'update', entity: 'SiteSettings', changes: Object.keys(req.valid.body) });
  ok(res, doc);
}

/** One request for everything the public homepage needs. */
export async function home(_req, res) {
  const now = new Date();
  const [settings, programs, coaches, testimonials, facilities, events, matches, gallery, announcements] = await Promise.all([
    SiteSettings.findById('site').lean(),
    Program.find({ isPublished: true }).sort({ order: 1 }).lean(),
    CoachPublicProfile.find({ isPublished: true }).sort({ order: 1 }).lean(),
    Testimonial.find({ isPublished: true, consentConfirmed: true }).sort({ order: 1 }).lean(),
    Facility.find({ isPublished: true }).sort({ order: 1 }).lean(),
    Event.find({ isPublished: true, startDate: { $gte: todayUTC() } }).sort({ startDate: 1 }).limit(4).lean(),
    Match.find({ isPublished: true }).sort({ date: -1 }).limit(6).select(PUBLIC_MATCH_FIELDS).lean(),
    GalleryItem.find({ isPublished: true, kind: 'image' }).sort({ order: 1, createdAt: -1 }).limit(8).populate('category', 'name slug').lean(),
    Announcement.find({ isPublic: true, publishAt: { $lte: now }, $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] })
      .sort({ pinned: -1, publishAt: -1 }).limit(3).select('title body publishAt pinned').lean(),
  ]);
  ok(res, { settings: settings || {}, programs, coaches, testimonials, facilities, events, matches: matches.map(toPublicMatch), gallery, announcements });
}

export async function publicFixtures(_req, res) {
  const [upcoming, results, tournaments, events] = await Promise.all([
    Match.find({ isPublished: true, status: 'scheduled', date: { $gte: todayUTC() } }).sort({ date: 1 }).limit(30).select(PUBLIC_MATCH_FIELDS).populate('tournament', 'name').lean(),
    Match.find({ isPublished: true, status: { $in: ['completed', 'abandoned', 'cancelled'] } }).sort({ date: -1 }).limit(30).select(PUBLIC_MATCH_FIELDS).populate('tournament', 'name').lean(),
    Tournament.find({ isPublished: true }).sort({ startDate: -1 }).limit(20).lean(),
    Event.find({ isPublished: true }).sort({ startDate: -1 }).limit(40).lean(),
  ]);
  ok(res, { upcoming: upcoming.map(toPublicMatch), results: results.map(toPublicMatch), tournaments, events });
}

export async function uploadImage(req, res) {
  if (!req.file) throw ApiError.badRequest('No file uploaded (field name: "file")');
  const ref = await storeImage(req.file, req.valid.query.folder);
  await audit(req, { action: 'upload', entity: 'Image', summary: ref.key });
  created(res, ref);
}

export async function subscribe(req, res) {
  const { email } = req.valid.body;
  await Subscriber.updateOne({ email }, { $set: { status: 'subscribed' }, $setOnInsert: { source: 'website' } }, { upsert: true });
  ok(res, { subscribed: true });
}

export async function listSubscribers(req, res) {
  const { page, limit, q, status, format } = req.valid.query;
  const filter = { ...(status && { status }), ...(q && { email: searchRegex(q) }) };
  if (format === 'csv') {
    const rows = await Subscriber.find(filter).sort({ createdAt: -1 }).lean();
    return sendCSV(res, 'subscribers.csv', rows, [{ label: 'Email', value: 'email' }, { label: 'Status', value: 'status' }, { label: 'Subscribed', value: 'createdAt' }]);
  }
  const result = await paginate(Subscriber, filter, { page, limit, sort: { createdAt: -1 } });
  ok(res, result.items, result.meta);
}

// ---------- Enquiries ----------

function fingerprint(body) {
  const basis = [body.type, body.phone?.replace(/\D/g, ''), (body.email || '').toLowerCase(), body.studentName || body.name, body.message || body.subject || ''].join('|');
  return crypto.createHash('sha256').update(basis).digest('hex');
}

export async function submitEnquiry(req, res) {
  const { website: _hp, ...body } = req.valid.body;
  const fp = fingerprint(body);
  // Same submission within 24h is treated as a duplicate (double-click, resubmits, simple spam).
  const dup = await Enquiry.exists({ fingerprint: fp, createdAt: { $gte: new Date(Date.now() - 86400000) } });
  if (dup) return ok(res, { received: true, duplicate: true });

  const data = { ...body, fingerprint: fp };
  if (body.type === 'registration') {
    data.name = body.studentName;
    data.dateOfBirth = parseDay(body.dateOfBirth);
  }
  const enquiry = await Enquiry.create(data);

  const admins = await User.find({ role: 'admin', isActive: true }).distinct('_id');
  await notifyUsers(admins, { type: 'system', title: `New ${body.type} enquiry`, message: `${data.name} (${body.phone})`, link: `/portal/enquiries?open=${enquiry._id}` });
  if (config.ENQUIRY_NOTIFY_EMAIL) {
    await sendMail({
      to: config.ENQUIRY_NOTIFY_EMAIL,
      subject: `New ${body.type} enquiry – ${data.name}`,
      text: `A new ${body.type} enquiry was submitted.\n\nName: ${data.name}\nPhone: ${body.phone}\nEmail: ${body.email || '-'}\n\nView it in the academy portal.`,
    });
  }
  created(res, { received: true, id: enquiry._id });
}

function enquiryFilter({ status, type, from, to, q }) {
  const filter = {};
  if (status) filter.status = status;
  if (type) filter.type = type;
  if (from || to) filter.createdAt = { ...(from && { $gte: parseDay(from) }), ...(to && { $lt: addDays(parseDay(to), 1) }) };
  if (q) filter.$or = [{ name: searchRegex(q) }, { phone: searchRegex(q) }, { email: searchRegex(q) }, { studentName: searchRegex(q) }];
  return filter;
}

export async function listEnquiries(req, res) {
  const { page, limit, sort, format, ...rest } = req.valid.query;
  const filter = enquiryFilter(rest);
  if (format === 'csv') {
    const rows = await Enquiry.find(filter).sort({ createdAt: -1 }).populate('program', 'title').lean();
    return sendCSV(res, 'enquiries.csv', rows, [
      { label: 'Date', value: 'createdAt' }, { label: 'Type', value: 'type' }, { label: 'Status', value: 'status' },
      { label: 'Name', value: 'name' }, { label: 'Phone', value: 'phone' }, { label: 'Email', value: 'email' },
      { label: 'Program', value: (r) => r.program?.title }, { label: 'Subject', value: 'subject' }, { label: 'Message', value: 'message' },
    ]);
  }
  const result = await paginate(Enquiry, filter, {
    page, limit, sort: buildSort(sort, ['createdAt', 'status', 'name']),
    populate: [{ path: 'program', select: 'title' }, { path: 'assignedTo', select: 'name' }, { path: 'event', select: 'title' }],
  });
  ok(res, result.items, result.meta);
}

export async function getEnquiry(req, res) {
  const e = await Enquiry.findById(req.valid.params.id)
    .populate('program', 'title').populate('event', 'title').populate('assignedTo', 'name').populate('notes.by', 'name').lean();
  if (!e) throw ApiError.notFound('Enquiry not found');
  ok(res, e);
}

export async function updateEnquiry(req, res) {
  const e = await Enquiry.findByIdAndUpdate(req.valid.params.id, req.valid.body, { returnDocument: 'after', runValidators: true });
  if (!e) throw ApiError.notFound('Enquiry not found');
  await audit(req, { action: 'update', entity: 'Enquiry', entityId: e._id, changes: req.valid.body });
  ok(res, e);
}

export async function addEnquiryNote(req, res) {
  const e = await Enquiry.findByIdAndUpdate(
    req.valid.params.id,
    { $push: { notes: { text: req.valid.body.text, by: req.user._id } } },
    { returnDocument: 'after' },
  ).populate('notes.by', 'name');
  if (!e) throw ApiError.notFound('Enquiry not found');
  ok(res, e.notes);
}
