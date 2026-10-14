import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Download, Plus, Receipt, Undo2, Pencil, Ban } from 'lucide-react';
import { toast } from 'sonner';
import { useApiMutation, useApiQuery } from '../../hooks/useApi';
import { useListParams } from '../../hooks/useListParams';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { downloadCSV, post, patch } from '../../services/api';
import { PageHeader, Tabs, Toolbar, StatCard } from '../../components/ui/misc';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Field';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { StatusBadge } from '../../components/ui/Feedback';
import { ContentManager } from '../../components/portal/ContentManager';
import { PaymentModal } from './PaymentModal';
import { AssignFeesModal } from './AssignFeesModal';
import { useStudentOptions, useProgramOptions } from '../shared/options';
import { FEE_STATUSES, PAYMENT_METHODS, BILLING_CYCLES } from '../../utils/constants';
import { date, fullName, money, titleCase, toInputDate } from '../../utils/format';
import { Wallet, AlertTriangle, CheckCircle2, CircleDollarSign } from 'lucide-react';

function Summary() {
  const q = useApiQuery('/fees/summary');
  const s = q.data?.data;
  return (
    <div className="stat-grid">
      <StatCard label="Billed (net of discounts)" value={s ? money(s.billed) : '—'} icon={CircleDollarSign} />
      <StatCard label="Collected" value={s ? money(s.collected) : '—'} icon={CheckCircle2} tone="success" />
      <StatCard label="Outstanding" value={s ? money(s.outstanding) : '—'} hint={s ? `${s.pendingCount} open records` : ''} icon={Wallet} tone="orange" />
      <StatCard label="Overdue" value={s ? money(s.overdueAmount) : '—'} hint={s ? `${s.overdueCount} records` : ''} icon={AlertTriangle} tone="danger" />
    </div>
  );
}

function Assignments() {
  const [params, set] = useListParams({ sort: '-dueDate' });
  const [paying, setPaying] = useState(null);
  const [editing, setEditing] = useState(null);
  const [cancelling, setCancelling] = useState(null);
  const [assigning, setAssigning] = useState(false);
  const students = useStudentOptions();
  const q = useApiQuery('/fees/assignments', params, { keepPrevious: true });
  const cancel = useApiMutation((reason) => post(`/fees/assignments/${cancelling._id}/cancel`, { reason }), { invalidate: ['/fees', '/reports'], success: 'Fee cancelled', onSuccess: () => setCancelling(null) });
  const remind = useApiMutation(() => post('/fees/reminders'), { success: (r) => `${r.reminders} reminder notification(s) sent` });
  return (
    <>
      <div className="card">
        <Toolbar>
          <select className="select" aria-label="Student" value={params.student || ''} onChange={(e) => set({ student: e.target.value })}>
            <option value="">All students</option>
            {students.data?.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <select className="select" aria-label="Status" value={params.status || ''} onChange={(e) => set({ status: e.target.value })}>
            <option value="">All statuses</option>
            {FEE_STATUSES.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
          </select>
          <label className="row" style={{ gap: 6, fontSize: 'var(--fs-sm)' }}>Due from <input className="input" type="date" value={params.dueFrom || ''} onChange={(e) => set({ dueFrom: e.target.value })} /></label>
          <label className="row" style={{ gap: 6, fontSize: 'var(--fs-sm)' }}>to <input className="input" type="date" value={params.dueTo || ''} onChange={(e) => set({ dueTo: e.target.value })} /></label>
          <div className="toolbar__grow" />
          <Button variant="outline" icon={Bell} loading={remind.isPending} onClick={() => remind.mutate()}>Send reminders</Button>
          <Button variant="outline" icon={Download} onClick={() => downloadCSV('/fees/assignments', params, 'fees.csv').catch((e) => toast.error(e.message))}>CSV</Button>
          <Button icon={Plus} onClick={() => setAssigning(true)}>Assign fees</Button>
        </Toolbar>
        <DataTable
          query={q}
          rows={q.data?.data}
          meta={q.data?.meta}
          sort={params.sort}
          onSort={(sort) => set({ sort })}
          onPage={(page) => set({ page }, { resetPage: false })}
          empty={{ title: 'No fee records', message: 'Assign a fee plan to students to start tracking payments.' }}
          columns={[
            { key: 'student', header: 'Student', render: (a) => <Link to={`/portal/students/${a.student?._id}?tab=fees`} className="cell-title">{fullName(a.student)}<div className="cell-sub">{a.student?.studentCode}</div></Link> },
            { key: 'title', header: 'Fee', render: (a) => a.title },
            { key: 'dueDate', header: 'Due', sortKey: 'dueDate', render: (a) => date(a.dueDate) },
            { key: 'amountDue', header: 'Amount', align: 'right', sortKey: 'amountDue', render: (a) => <>{money(a.amountDue - a.discount)}{a.discount > 0 && <div className="cell-sub">−{money(a.discount)} discount</div>}</> },
            { key: 'paid', header: 'Paid', align: 'right', render: (a) => money(a.amountPaid) },
            { key: 'balance', header: 'Balance', align: 'right', render: (a) => <strong>{money(a.balance)}</strong> },
            { key: 'status', header: 'Status', render: (a) => <StatusBadge status={a.status} /> },
            { key: 'a', header: '', render: (a) => a.status !== 'cancelled' && (
              <div className="inline-actions">
                {a.balance > 0 && <Button size="sm" onClick={() => setPaying(a)}>Record payment</Button>}
                <Button variant="ghost" size="sm" icon={Pencil} aria-label="Edit fee" onClick={() => setEditing(a)} />
                {a.amountPaid === 0 && <Button variant="ghost" size="sm" icon={Ban} aria-label="Cancel fee" onClick={() => setCancelling(a)} />}
              </div>
            ) },
          ]}
        />
      </div>
      {paying && <PaymentModal assignment={paying} onClose={() => setPaying(null)} />}
      <AssignFeesModal open={assigning} onClose={() => setAssigning(false)} />
      {editing && <EditAssignment a={editing} onClose={() => setEditing(null)} />}
      <ConfirmDialog open={Boolean(cancelling)} onClose={() => setCancelling(null)} onConfirm={(reason) => cancel.mutate(reason)} loading={cancel.isPending} requireReason title="Cancel this fee?" message={`"${cancelling?.title}" for ${fullName(cancelling?.student)} will be marked cancelled. This is recorded in the audit log.`} confirmLabel="Cancel fee" />
    </>
  );
}

function EditAssignment({ a, onClose }) {
  const [form, setForm] = useState({ title: a.title, dueDate: toInputDate(a.dueDate), discount: String(a.discount / 100), notes: a.notes || '' });
  const save = useApiMutation(
    () => patch(`/fees/assignments/${a._id}`, { title: form.title, dueDate: form.dueDate, discount: Number(form.discount || 0), notes: form.notes }),
    { invalidate: ['/fees', '/reports'], success: 'Fee updated', onSuccess: onClose },
  );
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  return (
    <Modal open onClose={onClose} title="Edit fee" footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button loading={save.isPending} onClick={() => save.mutate()}>Save</Button></>}>
      <div className="form-grid">
        <Input className="span-2" label="Title" value={form.title} onChange={set('title')} />
        <Input label="Due date" type="date" value={form.dueDate} onChange={set('dueDate')} />
        <Input label="Discount (₹)" type="number" step="0.01" min="0" value={form.discount} onChange={set('discount')} hint={`Amount due: ${money(a.amountDue)}`} />
        <Input className="span-2" label="Notes" value={form.notes} onChange={set('notes')} />
      </div>
    </Modal>
  );
}

function Transactions() {
  const [params, set] = useListParams();
  const [reversing, setReversing] = useState(null);
  const students = useStudentOptions();
  const q = useApiQuery('/payments', params, { keepPrevious: true });
  const reverse = useApiMutation((reason) => post(`/payments/${reversing._id}/reverse`, { reason }), { invalidate: ['/fees', '/payments', '/reports'], success: 'Transaction reversed', onSuccess: () => setReversing(null) });
  return (
    <div className="card">
      <Toolbar>
        <select className="select" aria-label="Student" value={params.student || ''} onChange={(e) => set({ student: e.target.value })}>
          <option value="">All students</option>
          {students.data?.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select className="select" aria-label="Method" value={params.method || ''} onChange={(e) => set({ method: e.target.value })}>
          <option value="">All methods</option>
          {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{titleCase(m)}</option>)}
        </select>
        <select className="select" aria-label="Type" value={params.type || ''} onChange={(e) => set({ type: e.target.value })}>
          <option value="">All types</option>
          {['payment', 'refund', 'reversal'].map((m) => <option key={m} value={m}>{titleCase(m)}</option>)}
        </select>
        <input className="input" type="date" aria-label="From" value={params.from || ''} onChange={(e) => set({ from: e.target.value })} />
        <input className="input" type="date" aria-label="To" value={params.to || ''} onChange={(e) => set({ to: e.target.value })} />
        <div className="toolbar__grow" />
        <Button variant="outline" icon={Download} onClick={() => downloadCSV('/payments', params, 'transactions.csv').catch((e) => toast.error(e.message))}>CSV</Button>
      </Toolbar>
      <DataTable
        query={q}
        rows={q.data?.data}
        meta={q.data?.meta}
        onPage={(page) => set({ page }, { resetPage: false })}
        empty={{ title: 'No transactions found' }}
        columns={[
          { key: 'receipt', header: 'Receipt', render: (t) => <span className="tabular">{t.receiptNumber}</span> },
          { key: 'paidAt', header: 'Date', render: (t) => date(t.paidAt) },
          { key: 'student', header: 'Student', render: (t) => fullName(t.student) },
          { key: 'fee', header: 'Fee', render: (t) => t.assignment?.title },
          { key: 'type', header: 'Type', render: (t) => <>{titleCase(t.type)}{t.reversed && <div className="cell-sub" style={{ color: 'var(--danger)' }}>Reversed</div>}</> },
          { key: 'method', header: 'Method', render: (t) => <>{titleCase(t.method)}{t.reference && <div className="cell-sub">{t.reference}</div>}</> },
          { key: 'amount', header: 'Amount', align: 'right', render: (t) => (t.type === 'payment' ? money(t.amount) : `−${money(t.amount)}`) },
          { key: 'by', header: 'Recorded by', render: (t) => t.recordedBy?.name },
          { key: 'a', header: '', render: (t) => (
            <div className="inline-actions">
              {t.type === 'payment' && <Button variant="ghost" size="sm" icon={Receipt} aria-label="View receipt" to={`/portal/receipts/${t._id}`} />}
              {t.type !== 'reversal' && !t.reversed && <Button variant="ghost" size="sm" icon={Undo2} aria-label="Reverse transaction" onClick={() => setReversing(t)} />}
            </div>
          ) },
        ]}
      />
      <ConfirmDialog open={Boolean(reversing)} onClose={() => setReversing(null)} onConfirm={(reason) => reverse.mutate(reason)} loading={reverse.isPending} requireReason
        title="Reverse this transaction?" message={`Receipt ${reversing?.receiptNumber} (${money(reversing?.amount)}) will be reversed. The original stays in the ledger and a reversal entry is added.`} confirmLabel="Reverse" />
    </div>
  );
}

function Plans() {
  const programs = useProgramOptions();
  return (
    <ContentManager
      resource="/fees/plans"
      title="Fee plans"
      singular="Fee plan"
      publishable={false}
      searchable={false}
      canDelete={false}
      fields={[
        { name: 'name', label: 'Name', required: true },
        { name: 'amount', label: 'Amount (₹)', type: 'number', required: true, step: '0.01', toForm: (v) => (v === undefined ? '' : String(v / 100)), toApi: (v) => Number(v) },
        { name: 'billingCycle', label: 'Billing cycle', type: 'select', options: BILLING_CYCLES, default: 'monthly' },
        { name: 'program', label: 'Program', type: 'select', options: (programs.data || []).map((p) => ({ value: p._id, label: p.title })), nullable: true },
        { name: 'isActive', label: 'Active', type: 'checkbox', default: true },
        { name: 'description', label: 'Description', type: 'textarea', rows: 2 },
      ]}
      columns={[
        { key: 'name', header: 'Plan', render: (p) => <span className="cell-title">{p.name}</span> },
        { key: 'amount', header: 'Amount', align: 'right', render: (p) => money(p.amount) },
        { key: 'billingCycle', header: 'Cycle', render: (p) => titleCase(p.billingCycle) },
        { key: 'program', header: 'Program', render: (p) => p.program?.title || '—' },
        { key: 'isActive', header: 'Status', render: (p) => <StatusBadge status={p.isActive ? 'active' : 'inactive'} /> },
      ]}
    />
  );
}

export default function FeesPage() {
  useDocumentTitle('Fees');
  const [tab, setTab] = useState('records');
  return (
    <>
      <PageHeader title="Fee Management" subtitle="Fee records, payments, receipts and plans. Amounts are recorded by staff after payment is received." breadcrumbs={[{ label: 'Portal', to: '/portal' }, { label: 'Fees' }]} />
      <Summary />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'records', label: 'Fee records' }, { value: 'transactions', label: 'Transactions' }, { value: 'plans', label: 'Fee plans' }]} />
      {tab === 'records' && <Assignments />}
      {tab === 'transactions' && <Transactions />}
      {tab === 'plans' && <Plans />}
    </>
  );
}

