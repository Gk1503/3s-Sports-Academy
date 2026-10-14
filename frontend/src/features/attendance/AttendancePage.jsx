import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCheck, Download, Save } from 'lucide-react';
import { toast } from 'sonner';
import { useApiMutation, useApiQuery } from '../../hooks/useApi';
import { useListParams } from '../../hooks/useListParams';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useAuth } from '../../context/AuthContext';
import { downloadCSV, post } from '../../services/api';
import { PageHeader, Tabs, Toolbar, Avatar } from '../../components/ui/misc';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Textarea } from '../../components/ui/Field';
import { Modal } from '../../components/ui/Modal';
import { Alert, EmptyState, ErrorState, PageLoader, StatusBadge } from '../../components/ui/Feedback';
import { useBatchOptions, useStudentOptions } from '../shared/options';
import { ATTENDANCE_STATUSES } from '../../utils/constants';
import { date, dateTime, fullName, isoDay, titleCase, addDays } from '../../utils/format';

const SHORT = { present: 'P', late: 'L', absent: 'A', excused: 'E' };

function SheetEditor({ data, batch, day, session, onSaved }) {
  const original = useMemo(() => Object.fromEntries(data.rows.map((r) => [r.student._id, { status: r.status, note: r.note || '' }])), [data]);
  const [rows, setRows] = useState(original);
  const [confirm, setConfirm] = useState(false);
  const [reason, setReason] = useState('');
  const changed = Object.entries(rows).filter(([id, v]) => v.status && (v.status !== original[id]?.status || v.note !== original[id]?.note));
  const corrections = changed.filter(([id]) => original[id]?.status);
  const unmarked = Object.values(rows).filter((v) => !v.status).length;
  const mark = useApiMutation((body) => post('/attendance/mark', body), {
    invalidate: ['/attendance', '/reports'],
    success: (r) => `Saved: ${r.created} new, ${r.updated} updated${r.skipped.length ? `, ${r.skipped.length} skipped` : ''}`,
    onSuccess: () => { setConfirm(false); onSaved(); },
  });
  const setAll = (status) => setRows((r) => Object.fromEntries(Object.entries(r).map(([id, v]) => [id, { ...v, status }])));
  const submit = () => mark.mutate({
    batch, date: day, session: session || undefined, reason: reason.trim() || undefined,
    records: changed.map(([student, v]) => ({ student, status: v.status, note: v.note.trim() || undefined })),
  });

  if (data.rows.length === 0) return <EmptyState title="No students enrolled in this batch on this date" />;
  return (
    <>
      <div className="row row--between" style={{ padding: '12px 16px 0' }}>
        {data.alreadyMarked ? <Alert>Attendance was already recorded for this session. Changes to existing entries are saved as corrections with an audit trail.</Alert> : <span />}
        <div className="row">
          <Button variant="outline" size="sm" icon={CheckCheck} onClick={() => setAll('present')}>All present</Button>
          <Button variant="outline" size="sm" onClick={() => setAll('absent')}>All absent</Button>
        </div>
      </div>
      <div role="list" aria-label="Students">
        {data.rows.map((r) => {
          const v = rows[r.student._id] || { status: null, note: '' };
          return (
            <div key={r.student._id} className="att-row" role="listitem">
              <div className="row" style={{ flexWrap: 'nowrap' }}>
                <Avatar name={fullName(r.student)} src={r.student.photo?.url} />
                <div><div className="cell-title">{fullName(r.student)}</div><div className="cell-sub">{r.student.studentCode}{r.markedBy ? ` · marked by ${r.markedBy}` : ''}{r.corrections ? ` · ${r.corrections} correction(s)` : ''}</div></div>
              </div>
              <div className="att-options" role="radiogroup" aria-label={`Attendance for ${fullName(r.student)}`}>
                {ATTENDANCE_STATUSES.map((st) => (
                  <button key={st} type="button" data-s={st} role="radio" aria-checked={v.status === st} title={titleCase(st)} onClick={() => setRows((x) => ({ ...x, [r.student._id]: { ...v, status: st } }))}>
                    {SHORT[st]}<span className="visually-hidden"> {st}</span>
                  </button>
                ))}
              </div>
              <input className="input" aria-label={`Note for ${fullName(r.student)}`} placeholder="Note (optional)" value={v.note} maxLength={300} onChange={(e) => setRows((x) => ({ ...x, [r.student._id]: { ...v, note: e.target.value } }))} />
            </div>
          );
        })}
      </div>
      <div className="sticky-actions">
        <span className="cell-sub">P = Present · L = Late · A = Absent · E = Excused{unmarked ? ` · ${unmarked} not marked` : ''}</span>
        <Button icon={Save} disabled={!changed.length} onClick={() => setConfirm(true)}>Save {changed.length ? `${changed.length} change${changed.length === 1 ? '' : 's'}` : ''}</Button>
      </div>
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Save attendance?"
        footer={<><Button variant="outline" onClick={() => setConfirm(false)}>Back</Button><Button loading={mark.isPending} disabled={corrections.length > 0 && reason.trim().length < 3} onClick={submit}>Confirm & save</Button></>}>
        <p>You are saving <strong>{changed.length}</strong> attendance entr{changed.length === 1 ? 'y' : 'ies'} for {date(day)}.</p>
        <ul className="chips-inline" style={{ listStyle: 'none', padding: 0 }}>
          {ATTENDANCE_STATUSES.map((st) => { const n = changed.filter(([, v]) => v.status === st).length; return n ? <li key={st}><StatusBadge status={st} label={`${titleCase(st)}: ${n}`} /></li> : null; })}
        </ul>
        {corrections.length > 0 && (
          <>
            <Alert tone="warning">{corrections.length} entr{corrections.length === 1 ? 'y changes' : 'ies change'} an existing record. A reason is required and the previous value is kept in the audit trail.</Alert>
            <Textarea label="Reason for correction" required rows={2} value={reason} onChange={(e) => setReason(e.target.value)} style={{ marginTop: 12 }} />
          </>
        )}
      </Modal>
    </>
  );
}

function MarkSheet() {
  const { user } = useAuth();
  const [sp, setSp] = useSearchParams();
  const batches = useBatchOptions();
  const batch = sp.get('batch') || '';
  const day = sp.get('date') || isoDay();
  const session = sp.get('session') || '';
  const sessions = useApiQuery('/training', { batch, from: day, to: day, limit: 20 }, { enabled: Boolean(batch) });
  const sheet = useApiQuery('/attendance/sheet', { batch, date: day, session: session || undefined }, { enabled: Boolean(batch) });
  const backdateLimit = user.role === 'coach' ? isoDay(addDays(new Date(), -3)) : undefined;
  const update = (patch) => setSp((prev) => { const n = new URLSearchParams(prev); Object.entries(patch).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k))); return n; }, { replace: true });

  return (
    <div className="card">
      <Toolbar>
        <select className="select" aria-label="Batch" value={batch} onChange={(e) => update({ batch: e.target.value, session: '' })}>
          <option value="">Choose a batch…</option>
          {batches.data?.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
        </select>
        <input className="input" type="date" aria-label="Date" value={day} max={isoDay()} min={backdateLimit} onChange={(e) => update({ date: e.target.value, session: '' })} />
        <select className="select" aria-label="Session" value={session} onChange={(e) => update({ session: e.target.value })} disabled={!batch}>
          <option value="">Regular batch session</option>
          {sessions.data?.data?.map((s) => <option key={s._id} value={s._id}>{s.title}{s.startTime ? ` (${s.startTime})` : ''}</option>)}
        </select>
      </Toolbar>
      {!batch && <EmptyState title="Choose a batch to mark attendance" message={user.role === 'coach' ? 'Coaches can record attendance for today and the previous 3 days.' : undefined} />}
      {batch && sheet.isLoading && <PageLoader />}
      {batch && sheet.isError && <ErrorState error={sheet.error} onRetry={sheet.refetch} />}
      {batch && sheet.data && (
        <SheetEditor key={`${batch}|${day}|${session}|${sheet.dataUpdatedAt}`} data={sheet.data.data} batch={batch} day={day} session={session} onSaved={sheet.refetch} />
      )}
    </div>
  );
}

function Records() {
  const [params, set] = useListParams({ from: isoDay(addDays(new Date(), -30)), to: isoDay() });
  const batches = useBatchOptions();
  const students = useStudentOptions();
  const q = useApiQuery('/attendance', params, { keepPrevious: true });
  return (
    <div className="card">
      <Toolbar>
        <select className="select" aria-label="Batch" value={params.batch || ''} onChange={(e) => set({ batch: e.target.value })}><option value="">All batches</option>{batches.data?.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}</select>
        <select className="select" aria-label="Student" value={params.student || ''} onChange={(e) => set({ student: e.target.value })}><option value="">All students</option>{students.data?.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select>
        <select className="select" aria-label="Status" value={params.status || ''} onChange={(e) => set({ status: e.target.value })}><option value="">All statuses</option>{ATTENDANCE_STATUSES.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}</select>
        <input className="input" type="date" aria-label="From" value={params.from || ''} onChange={(e) => set({ from: e.target.value })} />
        <input className="input" type="date" aria-label="To" value={params.to || ''} onChange={(e) => set({ to: e.target.value })} />
        <div className="toolbar__grow" />
        <Button variant="outline" icon={Download} onClick={() => downloadCSV('/attendance', params, 'attendance.csv').catch((e) => toast.error(e.message))}>CSV</Button>
      </Toolbar>
      <DataTable
        query={q}
        rows={q.data?.data}
        meta={q.data?.meta}
        onPage={(page) => set({ page }, { resetPage: false })}
        empty={{ title: 'No attendance records for these filters' }}
        columns={[
          { key: 'date', header: 'Date', render: (r) => date(r.date) },
          { key: 'student', header: 'Student', render: (r) => fullName(r.student) },
          { key: 'batch', header: 'Batch', render: (r) => <>{r.batch?.name}{r.sessionKey !== 'regular' && <div className="cell-sub">Training session</div>}</> },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          { key: 'note', header: 'Note', render: (r) => r.note || '—' },
          { key: 'by', header: 'Marked by', render: (r) => <>{r.markedBy?.name}<div className="cell-sub">{dateTime(r.updatedAt)}</div></> },
          { key: 'history', header: 'Corrections', render: (r) => (r.history?.length ? (
            <details><summary className="cell-sub" style={{ cursor: 'pointer' }}>{r.history.length} change(s)</summary>
              <ul style={{ margin: '4px 0 0', paddingLeft: 16, fontSize: 'var(--fs-xs)' }}>{r.history.map((h, i) => <li key={i}>Was <strong>{h.status}</strong> — {h.changedBy?.name}, {dateTime(h.changedAt)}{h.reason ? `: ${h.reason}` : ''}</li>)}</ul>
            </details>
          ) : '—') },
        ]}
      />
    </div>
  );
}

function Summary() {
  const [params, set] = useListParams({ from: isoDay(addDays(new Date(), -30)), to: isoDay() });
  const batches = useBatchOptions();
  const q = useApiQuery('/attendance/summary', { batch: params.batch, from: params.from, to: params.to });
  return (
    <div className="card">
      <Toolbar>
        <select className="select" aria-label="Batch" value={params.batch || ''} onChange={(e) => set({ batch: e.target.value })}><option value="">All batches</option>{batches.data?.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}</select>
        <input className="input" type="date" aria-label="From" value={params.from || ''} onChange={(e) => set({ from: e.target.value })} />
        <input className="input" type="date" aria-label="To" value={params.to || ''} onChange={(e) => set({ to: e.target.value })} />
        <div className="toolbar__grow" />
        <Button variant="outline" icon={Download} onClick={() => downloadCSV('/attendance/summary', { batch: params.batch, from: params.from, to: params.to }, 'attendance-summary.csv').catch((e) => toast.error(e.message))}>CSV</Button>
      </Toolbar>
      <DataTable
        query={q}
        rows={q.data?.data?.map((r) => ({ ...r, _id: r.student._id }))}
        empty={{ title: 'No attendance in this period' }}
        columns={[
          { key: 'student', header: 'Student', render: (r) => <><div className="cell-title">{fullName(r.student)}</div><div className="cell-sub">{r.student.studentCode}</div></> },
          { key: 'total', header: 'Sessions', align: 'right' },
          { key: 'present', header: 'Present', align: 'right' },
          { key: 'late', header: 'Late', align: 'right' },
          { key: 'absent', header: 'Absent', align: 'right' },
          { key: 'excused', header: 'Excused', align: 'right' },
          { key: 'percentage', header: 'Attendance', align: 'right', render: (r) => (r.percentage === null ? '—' : <strong style={{ color: r.percentage < 75 ? 'var(--danger)' : undefined }}>{r.percentage}%</strong>) },
        ]}
      />
    </div>
  );
}

export default function AttendancePage() {
  useDocumentTitle('Attendance');
  const [sp, setSp] = useSearchParams();
  const tab = sp.get('view') || 'mark';
  return (
    <>
      <PageHeader title="Attendance" subtitle="Mark daily or session attendance, review history and percentages" breadcrumbs={[{ label: 'Portal', to: '/portal' }, { label: 'Attendance' }]} />
      <Tabs value={tab} onChange={(v) => setSp(v === 'mark' ? {} : { view: v }, { replace: true })} tabs={[{ value: 'mark', label: 'Mark attendance' }, { value: 'records', label: 'Records' }, { value: 'summary', label: 'Student percentages' }]} />
      {tab === 'mark' && <MarkSheet />}
      {tab === 'records' && <Records />}
      {tab === 'summary' && <Summary />}
    </>
  );
}

