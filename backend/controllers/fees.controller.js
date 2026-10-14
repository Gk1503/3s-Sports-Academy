import { FeePlan, FeeAssignment, PaymentTransaction, StudentProfile, nextSequence } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { ok, created } from '../utils/respond.js';
import { buildSort, paginate, searchRegex } from '../utils/pagination.js';
import { parseDay, addDays, todayUTC } from '../utils/dates.js';
import { sendCSV } from '../utils/csv.js';
import { toRupees } from '../utils/money.js';
import { ROLES } from '../utils/roles.js';
import { audit } from '../services/audit.service.js';
import { ownStudent } from '../services/access.service.js';
import { recalculateAssignment, refreshOverdue, deriveStatus } from '../services/fee.service.js';
import { notifyUsers } from '../services/notification.service.js';

const studentPopulate = { path: 'student', select: 'firstName lastName studentCode guardian user' };
const name = (s) => (s ? `${s.firstName} ${s.lastName ?? ''}`.trim() : '');

/** Athletes only ever see their own fee data; all other access is admin-only (enforced by routes). */
async function restrictToOwn(req, filter) {
  if (req.user.role !== ROLES.ATHLETE) return filter;
  const me = await ownStudent(req);
  filter.student = me ? me._id : { $in: [] };
  return filter;
}

// ---------- Plans ----------
export async function listPlans(req, res) {
  const { q, isActive } = req.valid.query;
  const filter = { ...(q && { name: searchRegex(q) }), ...(isActive !== undefined && { isActive }) };
  ok(res, await FeePlan.find(filter).populate('program', 'title').sort({ isActive: -1, name: 1 }).lean());
}
export async function createPlan(req, res) {
  const plan = await FeePlan.create(req.valid.body);
  await audit(req, { action: 'create', entity: 'FeePlan', entityId: plan._id });
  created(res, plan);
}
export async function updatePlan(req, res) {
  const plan = await FeePlan.findByIdAndUpdate(req.valid.params.id, req.valid.body, { returnDocument: 'after', runValidators: true });
  if (!plan) throw ApiError.notFound('Fee plan not found');
  await audit(req, { action: 'update', entity: 'FeePlan', entityId: plan._id, changes: req.valid.body });
  ok(res, plan);
}

// ---------- Assignments ----------
export async function assignFees(req, res) {
  const { students, feePlan, title, amount, discount = 0, periodStart, periodEnd, dueDate, notes } = req.valid.body;
  let plan = null;
  if (feePlan) {
    plan = await FeePlan.findById(feePlan).lean();
    if (!plan || !plan.isActive) throw ApiError.badRequest('Fee plan not found or inactive');
  }
  const amountDue = amount ?? plan.amount;
  if (discount > amountDue) throw ApiError.badRequest('Discount cannot exceed the amount due');
  const found = await StudentProfile.find({ _id: { $in: students } }).select('_id user').lean();
  if (found.length !== students.length) throw ApiError.badRequest('One or more students were not found');

  const docs = found.map((s) => ({
    student: s._id, feePlan: plan?._id, title: title || plan.name, amountDue, discount,
    periodStart: periodStart ? parseDay(periodStart) : undefined, periodEnd: periodEnd ? parseDay(periodEnd) : undefined,
    dueDate: parseDay(dueDate), notes, createdBy: req.user._id,
  }));
  docs.forEach((d) => { d.status = deriveStatus({ ...d, amountPaid: 0 }); });

  const result = { created: 0, duplicates: 0 };
  try {
    const inserted = await FeeAssignment.insertMany(docs, { ordered: false });
    result.created = inserted.length;
  } catch (err) {
    if (!err.writeErrors && err.code !== 11000) throw err;
    result.created = err.insertedDocs?.length ?? err.result?.insertedCount ?? 0;
    result.duplicates = docs.length - result.created;
  }
  const userIds = found.map((s) => s.user).filter(Boolean);
  await notifyUsers(userIds, { type: 'fee', title: `New fee: ${title || plan.name}`, message: `₹${toRupees(amountDue - discount)} due by ${dueDate}`, link: '/portal/my-fees' });
  await audit(req, { action: 'assign', entity: 'FeeAssignment', summary: `${result.created} created`, changes: { students: students.length, feePlan, dueDate } });
  created(res, result);
}

function assignmentFilter({ student, status, dueFrom, dueTo, q }) {
  const filter = {};
  if (student) filter.student = student;
  if (status) filter.status = status;
  if (dueFrom || dueTo) filter.dueDate = { ...(dueFrom && { $gte: parseDay(dueFrom) }), ...(dueTo && { $lte: parseDay(dueTo) }) };
  if (q) filter.title = searchRegex(q);
  return filter;
}

export async function listAssignments(req, res) {
  await refreshOverdue();
  const { page, limit, sort, format, ...rest } = req.valid.query;
  const filter = await restrictToOwn(req, assignmentFilter(rest));
  if (format === 'csv') {
    const rows = await FeeAssignment.find(filter).sort({ dueDate: -1 }).populate(studentPopulate).lean({ virtuals: true });
    return sendCSV(res, 'fee-assignments.csv', rows, [
      { label: 'Student code', value: (r) => r.student?.studentCode }, { label: 'Student', value: (r) => name(r.student) }, { label: 'Fee', value: 'title' },
      { label: 'Due date', value: 'dueDate' }, { label: 'Amount (₹)', value: (r) => toRupees(r.amountDue) }, { label: 'Discount (₹)', value: (r) => toRupees(r.discount) },
      { label: 'Paid (₹)', value: (r) => toRupees(r.amountPaid) }, { label: 'Balance (₹)', value: (r) => toRupees(Math.max(0, r.amountDue - r.discount - r.amountPaid)) }, { label: 'Status', value: 'status' },
    ]);
  }
  const result = await paginate(FeeAssignment, filter, { page, limit, sort: buildSort(sort, ['dueDate', 'createdAt', 'amountDue', 'status'], { dueDate: -1 }), populate: studentPopulate });
  ok(res, result.items.map((a) => ({ ...a, balance: Math.max(0, a.amountDue - (a.discount || 0) - (a.amountPaid || 0)) })), result.meta);
}

export async function getAssignment(req, res) {
  const a = await FeeAssignment.findById(req.valid.params.id).populate(studentPopulate).populate('feePlan', 'name billingCycle').lean({ virtuals: true });
  if (!a) throw ApiError.notFound('Fee record not found');
  if (req.user.role === ROLES.ATHLETE) {
    const me = await ownStudent(req);
    if (!me || String(me._id) !== String(a.student._id)) throw ApiError.notFound('Fee record not found');
  }
  const transactions = await PaymentTransaction.find({ assignment: a._id }).sort({ paidAt: -1 }).populate('recordedBy', 'name').lean();
  ok(res, { ...a, balance: Math.max(0, a.amountDue - a.discount - a.amountPaid), transactions });
}

export async function updateAssignment(req, res) {
  const a = await FeeAssignment.findById(req.valid.params.id);
  if (!a) throw ApiError.notFound('Fee record not found');
  if (a.status === 'cancelled') throw ApiError.badRequest('Cancelled fee records cannot be edited');
  const { dueDate, discount, ...rest } = req.valid.body;
  if (dueDate) a.dueDate = parseDay(dueDate);
  if (discount !== undefined) {
    if (discount > a.amountDue) throw ApiError.badRequest('Discount cannot exceed the amount due');
    a.discount = discount;
  }
  a.set(rest);
  a.status = deriveStatus(a);
  await a.save();
  await audit(req, { action: 'update', entity: 'FeeAssignment', entityId: a._id, changes: req.valid.body });
  ok(res, a);
}

export async function cancelAssignment(req, res) {
  const a = await FeeAssignment.findById(req.valid.params.id);
  if (!a) throw ApiError.notFound('Fee record not found');
  if (a.amountPaid > 0) throw ApiError.badRequest('Refund or reverse recorded payments before cancelling this fee');
  a.status = 'cancelled';
  a.cancelledReason = req.valid.body.reason;
  await a.save();
  await audit(req, { action: 'cancel', entity: 'FeeAssignment', entityId: a._id, summary: req.valid.body.reason });
  ok(res, a);
}

// ---------- Transactions ----------
async function receiptNumber() {
  const seq = await nextSequence('receipt');
  return `3S-R${new Date().getUTCFullYear()}-${String(seq).padStart(5, '0')}`;
}

/** Records an offline payment received by the academy (cash, UPI, transfer...). Status is derived server side. */
export async function recordPayment(req, res) {
  const { amount, method, reference, paidAt, note, idempotencyKey } = req.valid.body;
  if (idempotencyKey) {
    const prior = await PaymentTransaction.findOne({ idempotencyKey }).lean();
    if (prior) return ok(res, { transaction: prior, duplicate: true });
  }
  const a = await FeeAssignment.findById(req.valid.params.id);
  if (!a) throw ApiError.notFound('Fee record not found');
  if (a.status === 'cancelled') throw ApiError.badRequest('Cannot record a payment against a cancelled fee');
  const balance = a.amountDue - a.discount - a.amountPaid;
  if (balance <= 0) throw ApiError.badRequest('This fee is already fully paid');
  if (amount > balance) throw ApiError.badRequest(`Amount exceeds the outstanding balance of ₹${toRupees(balance)}`);
  const when = paidAt ? parseDay(paidAt) : new Date();
  if (when > addDays(todayUTC(), 1)) throw ApiError.badRequest('Payment date cannot be in the future');

  // Atomically reserve the amount so concurrent submissions cannot overpay.
  const reserved = await FeeAssignment.updateOne(
    { _id: a._id, status: { $ne: 'cancelled' }, $expr: { $gte: [{ $subtract: [{ $subtract: ['$amountDue', '$discount'] }, '$amountPaid'] }, amount] } },
    { $inc: { amountPaid: amount } },
  );
  if (!reserved.modifiedCount) throw ApiError.conflict('The balance changed while saving. Please refresh and try again.');
  let tx;
  try {
    tx = await PaymentTransaction.create({
      assignment: a._id, student: a.student, type: 'payment', amount, method, reference, note, paidAt: when,
      receiptNumber: await receiptNumber(), idempotencyKey, recordedBy: req.user._id,
    });
  } finally {
    // Recompute from the transaction ledger (source of truth) whether or not creation succeeded.
    await recalculateAssignment(a._id);
  }
  const updated = await FeeAssignment.findById(a._id);
  await audit(req, { action: 'payment', entity: 'PaymentTransaction', entityId: tx._id, summary: `₹${toRupees(amount)} ${method} for ${a._id}` });
  const student = await StudentProfile.findById(a.student).select('user').lean();
  if (student?.user) await notifyUsers([student.user], { type: 'fee', title: 'Payment received', message: `₹${toRupees(amount)} received for ${a.title}. Receipt ${tx.receiptNumber}.`, link: '/portal/my-fees' });
  created(res, { transaction: tx, assignment: updated });
}

export async function refundPayment(req, res) {
  const a = await FeeAssignment.findById(req.valid.params.id);
  if (!a) throw ApiError.notFound('Fee record not found');
  const { amount, method, note } = req.valid.body;
  if (amount > a.amountPaid) throw ApiError.badRequest(`Refund cannot exceed the amount paid (₹${toRupees(a.amountPaid)})`);
  const tx = await PaymentTransaction.create({
    assignment: a._id, student: a.student, type: 'refund', amount, method, note, paidAt: new Date(), receiptNumber: await receiptNumber(), recordedBy: req.user._id,
  });
  const updated = await recalculateAssignment(a._id);
  await audit(req, { action: 'refund', entity: 'PaymentTransaction', entityId: tx._id, summary: `₹${toRupees(amount)}: ${note}` });
  created(res, { transaction: tx, assignment: updated });
}

/** Reverses an erroneous transaction. The original is kept and flagged; a reversal entry is added. */
export async function reverseTransaction(req, res) {
  const original = await PaymentTransaction.findOneAndUpdate(
    { _id: req.valid.params.id, reversed: false, type: { $in: ['payment', 'refund'] } },
    { $set: { reversed: true } },
    { returnDocument: 'after' },
  );
  if (!original) throw ApiError.badRequest('Transaction not found or already reversed');
  const tx = await PaymentTransaction.create({
    assignment: original.assignment, student: original.student, type: 'reversal', amount: original.amount, method: original.method,
    note: req.valid.body.reason, paidAt: new Date(), reverses: original._id, receiptNumber: await receiptNumber(), recordedBy: req.user._id,
  });
  const updated = await recalculateAssignment(original.assignment);
  await audit(req, { action: 'reverse', entity: 'PaymentTransaction', entityId: original._id, summary: req.valid.body.reason });
  created(res, { transaction: tx, assignment: updated });
}

export async function listTransactions(req, res) {
  const { page, limit, format, student, method, type, from, to } = req.valid.query;
  const filter = {};
  if (student) filter.student = student;
  if (method) filter.method = method;
  if (type) filter.type = type;
  if (from || to) filter.paidAt = { ...(from && { $gte: parseDay(from) }), ...(to && { $lt: addDays(parseDay(to), 1) }) };
  await restrictToOwn(req, filter);
  const populate = [{ path: 'student', select: 'firstName lastName studentCode' }, { path: 'assignment', select: 'title' }, { path: 'recordedBy', select: 'name' }];
  if (format === 'csv') {
    const rows = await PaymentTransaction.find(filter).sort({ paidAt: -1 }).populate(populate).lean();
    return sendCSV(res, 'transactions.csv', rows, [
      { label: 'Receipt', value: 'receiptNumber' }, { label: 'Date', value: 'paidAt' }, { label: 'Type', value: 'type' }, { label: 'Student', value: (r) => name(r.student) },
      { label: 'Fee', value: (r) => r.assignment?.title }, { label: 'Amount (₹)', value: (r) => toRupees(r.amount) }, { label: 'Method', value: 'method' },
      { label: 'Reference', value: 'reference' }, { label: 'Reversed', value: (r) => (r.reversed ? 'yes' : '') }, { label: 'Recorded by', value: (r) => r.recordedBy?.name },
    ]);
  }
  const result = await paginate(PaymentTransaction, filter, { page, limit, sort: { paidAt: -1, _id: -1 }, populate });
  ok(res, result.items, result.meta);
}

export async function getReceipt(req, res) {
  const tx = await PaymentTransaction.findById(req.valid.params.id)
    .populate({ path: 'student', select: 'firstName lastName studentCode guardian' })
    .populate('assignment', 'title amountDue discount amountPaid periodStart periodEnd dueDate status')
    .populate('recordedBy', 'name')
    .lean();
  if (!tx) throw ApiError.notFound('Receipt not found');
  if (req.user.role === ROLES.ATHLETE) {
    const me = await ownStudent(req);
    if (!me || String(me._id) !== String(tx.student._id)) throw ApiError.notFound('Receipt not found');
  }
  ok(res, tx);
}

export async function feeSummary(req, res) {
  await refreshOverdue();
  const filter = await restrictToOwn(req, { status: { $ne: 'cancelled' } });
  const [totals] = await FeeAssignment.aggregate([
    { $match: filter },
    {
      $group: {
        _id: null,
        billed: { $sum: { $subtract: ['$amountDue', '$discount'] } },
        collected: { $sum: '$amountPaid' },
        overdueCount: { $sum: { $cond: [{ $eq: ['$status', 'overdue'] }, 1, 0] } },
        pendingCount: { $sum: { $cond: [{ $in: ['$status', ['pending', 'partially_paid', 'overdue']] }, 1, 0] } },
        overdueAmount: { $sum: { $cond: [{ $eq: ['$status', 'overdue'] }, { $subtract: [{ $subtract: ['$amountDue', '$discount'] }, '$amountPaid'] }, 0] } },
      },
    },
  ]);
  const t = totals || { billed: 0, collected: 0, overdueCount: 0, pendingCount: 0, overdueAmount: 0 };
  ok(res, { ...t, outstanding: Math.max(0, t.billed - t.collected), _id: undefined });
}

/** Notify athletes with fees due within 7 days or overdue. */
export async function sendReminders(req, res) {
  await refreshOverdue();
  const due = await FeeAssignment.find({ status: { $in: ['pending', 'partially_paid', 'overdue'] }, dueDate: { $lte: addDays(todayUTC(), 7) } })
    .populate('student', 'user').lean();
  let sent = 0;
  for (const a of due) {
    if (!a.student?.user) continue;
    const bal = a.amountDue - a.discount - a.amountPaid;
    sent += await notifyUsers([a.student.user], {
      type: 'fee', title: a.status === 'overdue' ? `Overdue: ${a.title}` : `Fee due soon: ${a.title}`,
      message: `₹${toRupees(bal)} due on ${a.dueDate.toISOString().slice(0, 10)}`, link: '/portal/my-fees',
    });
  }
  await audit(req, { action: 'fee_reminders', entity: 'FeeAssignment', summary: `${sent} reminders` });
  ok(res, { reminders: sent, considered: due.length });
}
