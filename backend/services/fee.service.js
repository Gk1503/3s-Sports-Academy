import { FeeAssignment, PaymentTransaction } from '../models/index.js';
import { todayUTC } from '../utils/dates.js';

/** Paid amount = successful payments that are not reversed, minus refunds. */
export async function recalculateAssignment(assignmentId) {
  const txs = await PaymentTransaction.find({ assignment: assignmentId }).lean();
  let paid = 0;
  for (const t of txs) {
    if (t.type === 'payment' && !t.reversed) paid += t.amount;
    if (t.type === 'refund' && !t.reversed) paid -= t.amount;
  }
  paid = Math.max(0, paid);
  const a = await FeeAssignment.findById(assignmentId);
  if (!a) return null;
  a.amountPaid = paid;
  if (a.status !== 'cancelled') a.status = deriveStatus(a);
  await a.save();
  return a;
}

export function deriveStatus(a) {
  if (a.status === 'cancelled') return 'cancelled';
  const net = a.amountDue - (a.discount || 0);
  if (a.amountPaid >= net) return 'paid';
  if (a.dueDate < todayUTC()) return 'overdue';
  return a.amountPaid > 0 ? 'partially_paid' : 'pending';
}

/** Flip unpaid assignments past their due date to overdue. Cheap, idempotent; run before fee queries. */
export async function refreshOverdue() {
  await FeeAssignment.updateMany({ status: { $in: ['pending', 'partially_paid'] }, dueDate: { $lt: todayUTC() } }, { $set: { status: 'overdue' } });
}
