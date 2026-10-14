import { useState } from 'react';
import { useApiQuery } from '../../hooks/useApi';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/Feedback';
import { StatCard } from '../../components/ui/misc';
import { CheckCircle2, Clock, XCircle, ShieldCheck } from 'lucide-react';
import { date, isoDay, addDays, pct } from '../../utils/format';

/** Attendance summary + history for one student (respects server-side scoping). */
export function AttendanceHistory({ studentId }) {
  const [range, setRange] = useState({ from: isoDay(addDays(new Date(), -90)), to: isoDay() });
  const [page, setPage] = useState(1);
  const summary = useApiQuery('/attendance/summary', { student: studentId, ...range });
  const list = useApiQuery('/attendance', { student: studentId, ...range, page, limit: 15 }, { keepPrevious: true });
  const s = summary.data?.data?.[0];
  return (
    <>
      <div className="row" style={{ marginBottom: 12 }}>
        <label className="field" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>From <input className="input" type="date" value={range.from} max={range.to} onChange={(e) => { setRange((r) => ({ ...r, from: e.target.value })); setPage(1); }} /></label>
        <label className="field" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>To <input className="input" type="date" value={range.to} min={range.from} onChange={(e) => { setRange((r) => ({ ...r, to: e.target.value })); setPage(1); }} /></label>
      </div>
      <div className="stat-grid">
        <StatCard label="Attendance" value={pct(s?.percentage)} hint="Present + late; excused excluded" icon={CheckCircle2} tone="success" />
        <StatCard label="Present" value={s?.present ?? 0} icon={CheckCircle2} />
        <StatCard label="Late" value={s?.late ?? 0} icon={Clock} tone="orange" />
        <StatCard label="Absent" value={s?.absent ?? 0} icon={XCircle} tone="danger" />
        <StatCard label="Excused" value={s?.excused ?? 0} icon={ShieldCheck} />
      </div>
      <div className="card">
        <DataTable
          query={list}
          rows={list.data?.data}
          meta={list.data?.meta}
          onPage={setPage}
          empty={{ title: 'No attendance records in this period' }}
          columns={[
            { key: 'date', header: 'Date', render: (r) => date(r.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) },
            { key: 'batch', header: 'Batch', render: (r) => r.batch?.name },
            { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            { key: 'note', header: 'Note', render: (r) => r.note || '—' },
            { key: 'markedBy', header: 'Marked by', render: (r) => <>{r.markedBy?.name}{r.history?.length ? <div className="cell-sub">Corrected {r.history.length}×</div> : null}</> },
          ]}
        />
      </div>
    </>
  );
}
