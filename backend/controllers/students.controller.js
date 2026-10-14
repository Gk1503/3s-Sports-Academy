import { StudentProfile, BatchEnrollment, Batch, User, Enquiry, nextSequence } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { ok, created } from '../utils/respond.js';
import { buildSort, paginate, searchRegex } from '../utils/pagination.js';
import { parseDay } from '../utils/dates.js';
import { sendCSV } from '../utils/csv.js';
import { ROLES } from '../utils/roles.js';
import { audit } from '../services/audit.service.js';
import { removeImage } from '../services/storage/index.js';
import { studentIdsInScope, assertStudentAccess, ownStudent, canAccessBatch } from '../services/access.service.js';
import { createAccount } from './users.controller.js';
import { enrollStudent } from '../services/batch.service.js';

// Fields hidden from coaches: home address and internal admin notes.
const COACH_HIDDEN = '-address -notes';

function fieldsFor(user) {
  if (user.role === ROLES.ADMIN) return '';
  if (user.role === ROLES.ATHLETE) return '-notes';
  return COACH_HIDDEN;
}

async function attachBatches(students) {
  const ids = students.map((s) => s._id);
  const enrollments = await BatchEnrollment.find({ student: { $in: ids }, status: 'active' }).populate('batch', 'name status').lean();
  const map = new Map();
  for (const e of enrollments) {
    if (!e.batch) continue;
    const key = String(e.student);
    map.set(key, [...(map.get(key) || []), { _id: e.batch._id, name: e.batch.name, enrollmentId: e._id }]);
  }
  return students.map((s) => ({ ...s, batches: map.get(String(s._id)) || [] }));
}

function normalise(body) {
  const data = { ...body };
  for (const f of ['dateOfBirth', 'enrollmentDate']) if (data[f]) data[f] = parseDay(data[f]);
  for (const f of ['program', 'playingRole', 'battingStyle', 'bowlingStyle', 'dateOfBirth']) if (data[f] === null) data[f] = undefined;
  if (data.email === '') data.email = undefined;
  if (data.phone === '') data.phone = undefined;
  return data;
}

export async function listStudents(req, res) {
  const { page, limit, sort, q, status, program, batch, format } = req.valid.query;
  const filter = {};
  if (status) filter.status = status;
  if (program) filter.program = program;
  if (q) filter.$or = [{ firstName: searchRegex(q) }, { lastName: searchRegex(q) }, { studentCode: searchRegex(q) }, { 'guardian.name': searchRegex(q) }];
  if (batch) {
    if (!(await canAccessBatch(req, batch))) throw ApiError.notFound('Batch not found');
    filter._id = { $in: await BatchEnrollment.find({ batch, status: 'active' }).distinct('student') };
  }
  const scope = await studentIdsInScope(req);
  if (scope !== null) filter._id = filter._id ? { $in: filter._id.$in.filter((id) => scope.some((s) => String(s) === String(id))) } : { $in: scope };

  if (format === 'csv') {
    if (![ROLES.ADMIN, ROLES.SENIOR_COACH].includes(req.user.role)) throw ApiError.forbidden();
    const rows = await attachBatches(await StudentProfile.find(filter).select(fieldsFor(req.user)).populate('program', 'title').sort({ firstName: 1 }).lean({ virtuals: true }));
    return sendCSV(res, 'students.csv', rows, [
      { label: 'Code', value: 'studentCode' }, { label: 'First name', value: 'firstName' }, { label: 'Last name', value: 'lastName' },
      { label: 'Date of birth', value: 'dateOfBirth' }, { label: 'Status', value: 'status' }, { label: 'Program', value: (r) => r.program?.title },
      { label: 'Batches', value: (r) => r.batches.map((b) => b.name).join('; ') }, { label: 'Guardian', value: (r) => r.guardian?.name },
      { label: 'Guardian phone', value: (r) => r.guardian?.phone }, { label: 'Enrolled', value: 'enrollmentDate' },
    ]);
  }

  const result = await paginate(StudentProfile, filter, {
    page, limit, select: fieldsFor(req.user),
    sort: buildSort(sort, ['firstName', 'enrollmentDate', 'createdAt', 'status', 'studentCode'], { firstName: 1, _id: 1 }),
    populate: { path: 'program', select: 'title' },
  });
  ok(res, await attachBatches(result.items), result.meta);
}

export async function getStudent(req, res) {
  const id = req.valid.params.id;
  await assertStudentAccess(req, id);
  const student = await StudentProfile.findById(id).select(fieldsFor(req.user)).populate('program', 'title').populate('user', 'username isActive lastLoginAt').lean({ virtuals: true });
  if (!student) throw ApiError.notFound('Student not found');
  const [withBatches] = await attachBatches([student]);
  ok(res, withBatches);
}

export async function getMyStudent(req, res) {
  const me = await ownStudent(req);
  if (!me) throw ApiError.notFound('No student profile is linked to your account yet. Please contact the academy.');
  req.valid = { ...req.valid, params: { id: String(me._id) } };
  return getStudent(req, res);
}

export async function createStudent(req, res) {
  const { batch, createLogin, enquiry, ...body } = req.valid.body;
  if (batch) {
    // Validate the batch up front so a full/closed batch never leaves a half-created student behind.
    const b = await Batch.findById(batch).select('name capacity status').lean();
    if (!b) throw ApiError.badRequest('Selected batch does not exist');
    if (b.status === 'completed') throw ApiError.badRequest('Cannot add students to a completed batch');
    if ((await BatchEnrollment.countDocuments({ batch, status: 'active' })) >= b.capacity) {
      throw ApiError.conflict(`Batch "${b.name}" is full (capacity ${b.capacity}). Choose another batch or assign one later.`);
    }
  }
  const seq = await nextSequence('student');
  const data = normalise({ ...body, studentCode: `3S-${String(seq).padStart(4, '0')}`, enquiry });
  let account = null;
  if (createLogin) {
    account = await createAccount({ name: [body.firstName, body.lastName].filter(Boolean).join(' '), username: createLogin.username, email: data.email, role: 'athlete' });
    data.user = account.user._id;
  }
  let student;
  try {
    student = await StudentProfile.create(data);
  } catch (err) {
    if (account) await User.deleteOne({ _id: account.user._id }); // keep account & profile consistent
    throw err;
  }
  if (batch) {
    try {
      await enrollStudent({ studentId: student._id, batchId: batch, by: req.user._id });
    } catch (err) {
      // Roll back (e.g. the batch filled up between the check and now) so the admin can safely retry.
      await StudentProfile.deleteOne({ _id: student._id });
      if (account) await User.deleteOne({ _id: account.user._id });
      throw err;
    }
  }
  if (enquiry) await Enquiry.updateOne({ _id: enquiry }, { status: 'converted', convertedStudent: student._id });
  await audit(req, { action: 'create', entity: 'StudentProfile', entityId: student._id });
  created(res, { student, tempPassword: account?.tempPassword ?? null, username: account?.user.username ?? null });
}

export async function updateStudent(req, res) {
  const student = await StudentProfile.findById(req.valid.params.id);
  if (!student) throw ApiError.notFound('Student not found');
  const oldPhoto = student.photo?.key ? student.photo.toObject?.() ?? student.photo : null;
  const data = normalise(req.valid.body);
  student.set(data);
  await student.save();
  if (oldPhoto && student.photo?.key !== oldPhoto.key) await removeImage(oldPhoto);
  if (data.status && data.status !== 'active' && student.user) {
    // Deactivate login when a student leaves; reactivate when they return.
    await User.updateOne({ _id: student.user }, { isActive: false, $inc: { tokenVersion: 1 } });
  } else if (data.status === 'active' && student.user) {
    await User.updateOne({ _id: student.user }, { isActive: true });
  }
  await audit(req, { action: 'update', entity: 'StudentProfile', entityId: student._id, changes: Object.keys(req.valid.body) });
  ok(res, student);
}

export async function createStudentAccount(req, res) {
  const student = await StudentProfile.findById(req.valid.params.id);
  if (!student) throw ApiError.notFound('Student not found');
  if (student.user) throw ApiError.conflict('This student already has a login');
  const { user, tempPassword } = await createAccount({ name: student.fullName, username: req.valid.body.username, email: student.email, role: 'athlete' });
  student.user = user._id;
  await student.save();
  await audit(req, { action: 'create_account', entity: 'StudentProfile', entityId: student._id });
  created(res, { username: user.username, tempPassword });
}

export async function addEnrollment(req, res) {
  const { id } = req.valid.params;
  const { batch } = req.valid.body;
  if (!(await StudentProfile.exists({ _id: id }))) throw ApiError.notFound('Student not found');
  if (!(await canAccessBatch(req, batch))) throw ApiError.notFound('Batch not found');
  const enrollment = await enrollStudent({ studentId: id, batchId: batch, by: req.user._id });
  await audit(req, { action: 'enroll', entity: 'StudentProfile', entityId: id, summary: `batch=${batch}` });
  created(res, enrollment);
}

/** Lightweight active-student list for pickers (scoped to the caller). */
export async function studentOptions(req, res) {
  const filter = { status: 'active' };
  const scope = await studentIdsInScope(req);
  if (scope !== null) filter._id = { $in: scope };
  ok(res, await StudentProfile.find(filter).select('firstName lastName studentCode').sort({ firstName: 1 }).limit(2000).lean({ virtuals: true }));
}
