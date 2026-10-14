import mongoose from 'mongoose';

const { Schema } = mongoose;
const paise = { type: Number, min: 0, validate: { validator: Number.isInteger, message: 'Amount must be in whole paise' } };

export const BILLING_CYCLES = ['one_time', 'monthly', 'quarterly', 'half_yearly', 'yearly'];

const feePlanSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 500 },
    program: { type: Schema.Types.ObjectId, ref: 'Program' },
    amount: { ...paise, required: true },
    billingCycle: { type: String, enum: BILLING_CYCLES, default: 'monthly' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);
feePlanSchema.index({ name: 1 }, { unique: true });
export const FeePlan = mongoose.model('FeePlan', feePlanSchema);

export const FEE_STATUSES = ['pending', 'partially_paid', 'paid', 'overdue', 'cancelled'];

// A single amount owed by a student for a period (effectively an invoice).
const feeAssignmentSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: 'StudentProfile', required: true },
    feePlan: { type: Schema.Types.ObjectId, ref: 'FeePlan' },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    periodStart: Date,
    periodEnd: Date,
    amountDue: { ...paise, required: true },
    discount: { ...paise, default: 0 },
    // Cached sum of payment transactions minus refunds; recalculated by the fee service only.
    amountPaid: { ...paise, default: 0 },
    dueDate: { type: Date, required: true },
    status: { type: String, enum: FEE_STATUSES, default: 'pending' },
    cancelledReason: String,
    notes: { type: String, trim: true, maxlength: 500 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } },
);
feeAssignmentSchema.virtual('balance').get(function balance() {
  return Math.max(0, this.amountDue - (this.discount || 0) - (this.amountPaid || 0));
});
feeAssignmentSchema.index({ student: 1, dueDate: -1 });
feeAssignmentSchema.index({ status: 1, dueDate: 1 });
// Prevents assigning the same plan twice for the same period.
feeAssignmentSchema.index(
  { student: 1, feePlan: 1, periodStart: 1 },
  { unique: true, partialFilterExpression: { feePlan: { $exists: true }, periodStart: { $exists: true }, status: { $in: ['pending', 'partially_paid', 'paid', 'overdue'] } } },
);
export const FeeAssignment = mongoose.model('FeeAssignment', feeAssignmentSchema);

export const PAYMENT_METHODS = ['cash', 'upi', 'bank_transfer', 'cheque', 'card', 'other'];

const transactionSchema = new Schema(
  {
    assignment: { type: Schema.Types.ObjectId, ref: 'FeeAssignment', required: true },
    student: { type: Schema.Types.ObjectId, ref: 'StudentProfile', required: true },
    type: { type: String, enum: ['payment', 'refund', 'reversal'], default: 'payment' },
    amount: { ...paise, required: true },
    method: { type: String, enum: PAYMENT_METHODS, required: true },
    reference: { type: String, trim: true, maxlength: 80 },
    receiptNumber: { type: String, required: true },
    paidAt: { type: Date, required: true },
    note: { type: String, trim: true, maxlength: 300 },
    reverses: { type: Schema.Types.ObjectId, ref: 'PaymentTransaction' },
    reversed: { type: Boolean, default: false },
    idempotencyKey: { type: String, maxlength: 80 },
    recordedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);
transactionSchema.index({ receiptNumber: 1 }, { unique: true });
transactionSchema.index({ idempotencyKey: 1 }, { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } });
transactionSchema.index(
  { method: 1, reference: 1 },
  { unique: true, partialFilterExpression: { reference: { $type: 'string' }, type: 'payment' } },
);
transactionSchema.index({ student: 1, paidAt: -1 });
transactionSchema.index({ assignment: 1 });
transactionSchema.index({ paidAt: -1 });
export const PaymentTransaction = mongoose.model('PaymentTransaction', transactionSchema);
