import { useApiQuery } from '../../hooks/useApi';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/Feedback';
import { Button } from '../../components/ui/Button';
import { StatCard } from '../../components/ui/misc';
import { Wallet, CheckCircle2, AlertTriangle, Receipt } from 'lucide-react';
import { date, money, titleCase } from '../../utils/format';

/** Fee records and payment history for one student. Athletes receive only their own data from the API. */
export function StudentFees({ studentId, onPay }) {
  const params = studentId ? { student: studentId } : {};
  const assignments = useApiQuery('/fees/assignments', { ...params, limit: 50 });
  const tx = useApiQuery('/payments', { ...params, limit: 50 });
  const rows = assignments.data?.data || [];
  const open = rows.filter((a) => ['pending', 'partially_paid', 'overdue'].includes(a.status));
  return (
    <>
      <div className="stat-grid">
        <StatCard label="Outstanding" value={money(open.reduce((s, a) => s + a.balance, 0))} icon={Wallet} tone={open.some((a) => a.status === 'overdue') ? 'danger' : 'navy'} />
        <StatCard label="Paid (listed records)" value={money(rows.reduce((s, a) => s + a.amountPaid, 0))} icon={CheckCircle2} tone="success" />
        <StatCard label="Overdue records" value={rows.filter((a) => a.status === 'overdue').length} icon={AlertTriangle} tone="danger" />
      </div>
      <section className="card" style={{ marginBottom: 16 }}>
        <header className="card__header"><h2 className="card__title">Fee records</h2></header>
        <DataTable
          query={assignments}
          rows={rows}
          empty={{ title: 'No fee records' }}
          columns={[
            { key: 'title', header: 'Fee', render: (a) => <><div className="cell-title">{a.title}</div>{a.periodStart && <div className="cell-sub">From {date(a.periodStart)}</div>}</> },
            { key: 'dueDate', header: 'Due', render: (a) => date(a.dueDate) },
            { key: 'amount', header: 'Amount', align: 'right', render: (a) => money(a.amountDue - a.discount) },
            { key: 'paid', header: 'Paid', align: 'right', render: (a) => money(a.amountPaid) },
            { key: 'balance', header: 'Balance', align: 'right', render: (a) => <strong>{money(a.balance)}</strong> },
            { key: 'status', header: 'Status', render: (a) => <StatusBadge status={a.status} /> },
            ...(onPay ? [{ key: 'pay', header: '', render: (a) => (a.balance > 0 && a.status !== 'cancelled' ? <Button size="sm" onClick={() => onPay(a)}>Record payment</Button> : null) }] : []),
          ]}
        />
      </section>
      <section className="card">
        <header className="card__header"><h2 className="card__title">Payment history</h2></header>
        <DataTable
          query={tx}
          rows={tx.data?.data}
          empty={{ title: 'No payments recorded' }}
          columns={[
            { key: 'receiptNumber', header: 'Receipt', render: (t) => <span className="tabular">{t.receiptNumber}</span> },
            { key: 'paidAt', header: 'Date', render: (t) => date(t.paidAt) },
            { key: 'fee', header: 'Fee', render: (t) => t.assignment?.title },
            { key: 'type', header: 'Type', render: (t) => <>{titleCase(t.type)}{t.reversed && <div className="cell-sub">Reversed</div>}</> },
            { key: 'method', header: 'Method', render: (t) => titleCase(t.method) },
            { key: 'amount', header: 'Amount', align: 'right', render: (t) => (t.type === 'payment' ? money(t.amount) : `−${money(t.amount)}`) },
            { key: 'r', header: '', render: (t) => (t.type === 'payment' ? <Button variant="ghost" size="sm" icon={Receipt} to={`/portal/receipts/${t._id}`}>Receipt</Button> : null) },
          ]}
        />
      </section>
    </>
  );
}
