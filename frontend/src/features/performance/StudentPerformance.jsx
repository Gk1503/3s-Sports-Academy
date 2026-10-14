import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useApiMutation, useApiQuery } from '../../hooks/useApi';
import { useAuth, hasRole } from '../../context/AuthContext';
import { del } from '../../services/api';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Badge } from '../../components/ui/Feedback';
import { Tabs } from '../../components/ui/misc';
import { MultiLineChart, dayLabel } from '../../components/portal/Charts';
import { PerformanceRecordModal } from './PerformanceRecordModal';
import { PERF_CATEGORIES } from '../../utils/constants';
import { date, titleCase } from '../../utils/format';

const DERIVED = { strikeRate: 'Strike rate', economy: 'Economy', catchSuccess: 'Catch success %' };

/** Progress charts (from recorded data only) and the record list for one student. */
export function StudentPerformance({ studentId }) {
  const { user } = useAuth();
  const canRecord = hasRole(user, 'admin', 'senior_coach', 'coach');
  const [category, setCategory] = useState('batting');
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [page, setPage] = useState(1);
  const progress = useApiQuery('/performance/progress', { student: studentId, category });
  const records = useApiQuery('/performance', { student: studentId, category, page, limit: 10 }, { keepPrevious: true });
  const remove = useApiMutation((id) => del(`/performance/${id}`), { invalidate: ['/performance'], success: 'Record deleted', onSuccess: () => setRemoving(null) });

  const p = progress.data?.data;
  // Chart each metric that has data, grouped so only metrics sharing a unit share an axis.
  const groups = useMemo(() => {
    if (!p) return [];
    const withData = [...p.metrics.filter((m) => p.points.some((pt) => pt[m.key] !== undefined)).map((m) => ({ key: m.key, label: m.label, unit: m.type === 'rating' ? 'rating' : m.unit || '' })),
      ...Object.entries(DERIVED).filter(([k]) => p.points.some((pt) => pt[k] !== undefined)).map(([key, label]) => ({ key, label, unit: key }))];
    const byUnit = {};
    withData.forEach((m) => { (byUnit[m.unit] ||= []).push(m); });
    return Object.values(byUnit).map((series) => series.slice(0, 4));
  }, [p]);

  return (
    <>
      <div className="row row--between" style={{ marginBottom: 8 }}>
        <Tabs value={category} onChange={(c) => { setCategory(c); setPage(1); }} tabs={PERF_CATEGORIES.map((c) => ({ value: c, label: `${titleCase(c)}${p?.counts?.[c] ? ` (${p.counts[c]})` : ''}` }))} label="Performance category" />
        {canRecord && <Button icon={Plus} size="sm" onClick={() => setEditing({})}>Record performance</Button>}
      </div>
      {groups.length > 0 && (
        <div className="two-col" style={{ marginBottom: 16 }}>
          {groups.map((series) => (
            <section key={series.map((s) => s.key).join()} className="card chart-card">
              <header className="card__header"><h3 className="card__title">{series.map((s) => s.label).join(' · ')}</h3></header>
              <div className="card__body"><MultiLineChart data={p.points.map((pt) => ({ ...pt, date: pt.date }))} x="date" series={series} xFormat={dayLabel} height={220} /></div>
            </section>
          ))}
        </div>
      )}
      <div className="card">
        <DataTable
          query={records}
          rows={records.data?.data}
          meta={records.data?.meta}
          onPage={setPage}
          empty={{ title: `No ${category} records yet`, message: canRecord ? 'Record a session to start tracking progress.' : 'Your coaches will add records as you train.' }}
          columns={[
            { key: 'date', header: 'Date', render: (r) => date(r.date) },
            { key: 'metrics', header: 'Metrics', render: (r) => (
              <div className="chips-inline">
                {r.metrics.map((m) => <Badge key={m.key} tone="navy">{p?.metrics.find((d) => d.key === m.key)?.label || m.key}: {m.value}</Badge>)}
                {Object.entries(r.derived || {}).map(([k, v]) => <Badge key={k} tone="orange">{DERIVED[k]}: {v}</Badge>)}
                {!r.metrics.length && '—'}
              </div>
            ) },
            { key: 'observations', header: 'Observations', render: (r) => r.observations || '—' },
            { key: 'by', header: 'Recorded by', render: (r) => r.recordedBy?.name },
            ...(canRecord ? [{ key: 'a', header: '', render: (r) => ((user.role !== 'coach' || r.recordedBy?._id === user.id) ? (
              <div className="inline-actions">
                <Button variant="ghost" size="sm" icon={Pencil} aria-label="Edit record" onClick={() => setEditing(r)} />
                <Button variant="ghost" size="sm" icon={Trash2} aria-label="Delete record" onClick={() => setRemoving(r)} />
              </div>
            ) : null) }] : []),
          ]}
        />
      </div>
      <PerformanceRecordModal open={Boolean(editing)} onClose={() => setEditing(null)} studentId={studentId} record={editing?._id ? editing : null} />
      <ConfirmDialog open={Boolean(removing)} onClose={() => setRemoving(null)} onConfirm={() => remove.mutate(removing._id)} loading={remove.isPending} title="Delete this record?" message="The performance record will be permanently removed." confirmLabel="Delete" />
    </>
  );
}
