import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { Modal } from '../../components/ui/Modal';
import { Input, Select, Textarea } from '../../components/ui/Field';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Feedback';
import { post } from '../../services/api';
import { useApiMutation } from '../../hooks/useApi';
import { PAYMENT_METHODS } from '../../utils/constants';
import { fullName, isoDay, money, titleCase } from '../../utils/format';

/**
 * Records an offline payment received by the academy. The server validates the amount against
 * the outstanding balance and derives the fee status; a per-dialog idempotency key prevents double entry.
 */
export function PaymentModal({ assignment, onClose }) {
  const navigate = useNavigate();
  const idempotencyKey = useMemo(() => crypto.randomUUID(), []);
  const [error, setError] = useState('');
  const balance = assignment.balance ?? assignment.amountDue - assignment.discount - assignment.amountPaid;
  const { register, handleSubmit, formState: { errors } } = useForm({ defaultValues: { amount: (balance / 100).toString(), method: 'cash', paidAt: isoDay(), reference: '', note: '' } });
  const pay = useApiMutation((body) => post(`/fees/assignments/${assignment._id}/payments`, body), {
    invalidate: ['/fees', '/payments', '/reports', '/students'],
    success: (d) => (d.duplicate ? 'This payment was already recorded' : `Payment recorded · receipt ${d.transaction.receiptNumber}`),
    onSuccess: (d) => { onClose(); if (!d.duplicate) navigate(`/portal/receipts/${d.transaction._id}`); },
    onError: (e) => setError(e.message),
  });
  const submit = (v) => pay.mutate({ amount: Number(v.amount), method: v.method, paidAt: v.paidAt, reference: v.reference.trim() || undefined, note: v.note.trim() || undefined, idempotencyKey });

  return (
    <Modal open onClose={onClose} title="Record payment">
      <form onSubmit={handleSubmit(submit)} noValidate className="stack">
        <Alert tone="info">
          <strong>{assignment.title}</strong>{assignment.student && <> · {fullName(assignment.student)}</>}<br />
          Outstanding balance: <strong>{money(balance)}</strong>
        </Alert>
        {error && <Alert tone="danger">{error}</Alert>}
        <div className="form-grid">
          <Input label="Amount (₹)" type="number" step="0.01" min="0.01" max={balance / 100} required error={errors.amount?.message}
            {...register('amount', { required: 'Enter an amount', validate: (v) => (Number(v) > 0 && Number(v) * 100 <= balance + 0.5) || `Must be between ₹0.01 and ${money(balance)}` })} />
          <Select label="Method" options={PAYMENT_METHODS.map((m) => ({ value: m, label: titleCase(m) }))} {...register('method')} />
          <Input label="Payment date" type="date" max={isoDay()} {...register('paidAt')} />
          <Input label="Reference" hint="UPI/transaction/cheque number" {...register('reference')} />
          <Textarea className="span-2" label="Note" rows={2} {...register('note')} />
        </div>
        <p className="field__hint">Record payments only after the money has been received. Online card payments are not processed by this portal.</p>
        <div className="form-actions">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={pay.isPending}>Record payment</Button>
        </div>
      </form>
    </Modal>
  );
}
