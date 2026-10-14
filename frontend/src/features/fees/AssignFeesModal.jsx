import { useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { Input, Select, Textarea } from '../../components/ui/Field';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Feedback';
import { post, get } from '../../services/api';
import { useApiMutation, useApiQuery } from '../../hooks/useApi';
import { useStudentOptions, useBatchOptions } from '../shared/options';
import { StudentPicker } from '../shared/StudentPicker';
import { isoDay, money } from '../../utils/format';

export function AssignFeesModal({ open, onClose }) {
  const plans = useApiQuery('/fees/plans', { isActive: 'true' }, { enabled: open });
  const students = useStudentOptions(open);
  const batches = useBatchOptions(open);
  const [form, setForm] = useState(() => ({ feePlan: '', title: '', amount: '', discount: '', periodStart: isoDay(), dueDate: isoDay(new Date(Date.now() + 10 * 86400000)), notes: '' }));
  const [selected, setSelected] = useState([]);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const assign = useApiMutation((body) => post('/fees/assignments', body), {
    invalidate: ['/fees', '/reports'],
    success: (r) => `${r.created} fee record(s) created${r.duplicates ? ` · ${r.duplicates} skipped (already assigned for this period)` : ''}`,
    onSuccess: () => { setSelected([]); onClose(); },
    onError: (e) => setError(e.details?.map((d) => d.message).join(', ') || e.message),
  });
  const plan = plans.data?.data?.find((p) => p._id === form.feePlan);

  async function addBatch(batchId) {
    if (!batchId) return;
    const res = await get('/students', { batch: batchId, status: 'active', limit: 100 });
    setSelected((s) => [...new Set([...s, ...res.data.map((x) => x._id)])]);
  }

  const submit = () => {
    setError('');
    if (!selected.length) return setError('Select at least one student');
    if (!form.feePlan && (!form.title || form.amount === '')) return setError('Choose a fee plan, or enter a title and amount');
    assign.mutate({
      students: selected, feePlan: form.feePlan || undefined, title: form.title || undefined,
      amount: form.amount === '' ? undefined : Number(form.amount), discount: form.discount === '' ? undefined : Number(form.discount),
      periodStart: form.periodStart || undefined, dueDate: form.dueDate, notes: form.notes || undefined,
    });
  };

  return (
    <Modal open={open} onClose={onClose} title="Assign fees" size="lg" footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button loading={assign.isPending} onClick={submit}>Assign to {selected.length} student{selected.length === 1 ? '' : 's'}</Button></>}>
      {error && <div style={{ marginBottom: 12 }}><Alert tone="danger">{error}</Alert></div>}
      <div className="form-grid">
        <Select label="Fee plan" placeholder="Custom fee (no plan)" value={form.feePlan} onChange={set('feePlan')} options={(plans.data?.data || []).map((p) => ({ value: p._id, label: `${p.name} · ${money(p.amount)}` }))} />
        <Input label="Title" placeholder={plan?.name || 'e.g. Monthly coaching – June'} value={form.title} onChange={set('title')} hint={plan ? 'Optional — defaults to the plan name' : 'Required for custom fees'} />
        <Input label="Amount (₹)" type="number" step="0.01" min="0" placeholder={plan ? String(plan.amount / 100) : ''} value={form.amount} onChange={set('amount')} hint={plan ? 'Leave blank to use the plan amount' : undefined} />
        <Input label="Discount (₹)" type="number" step="0.01" min="0" value={form.discount} onChange={set('discount')} />
        <Input label="Period start" type="date" value={form.periodStart} onChange={set('periodStart')} hint="Prevents assigning the same plan twice for a period" />
        <Input label="Due date" type="date" required value={form.dueDate} onChange={set('dueDate')} />
        <Textarea className="span-2" label="Notes" rows={2} value={form.notes} onChange={set('notes')} />
      </div>
      <div className="row row--between" style={{ margin: '16px 0 8px' }}>
        <p className="detail-label" style={{ margin: 0 }}>Students</p>
        <select className="select" style={{ width: 'auto' }} aria-label="Add all students from a batch" value="" onChange={(e) => addBatch(e.target.value)}>
          <option value="">+ Add everyone in a batch…</option>
          {batches.data?.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
        </select>
      </div>
      <StudentPicker options={students.data} value={selected} onChange={setSelected} />
    </Modal>
  );
}
