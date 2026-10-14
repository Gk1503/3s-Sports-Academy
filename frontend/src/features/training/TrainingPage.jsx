import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useApiMutation, useApiQuery } from '../../hooks/useApi';
import { useListParams } from '../../hooks/useListParams';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useAuth } from '../../context/AuthContext';
import { del } from '../../services/api';
import { PageHeader, SearchInput, Toolbar } from '../../components/ui/misc';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { StatusBadge, Badge } from '../../components/ui/Feedback';
import { SessionFormModal } from './SessionFormModal';
import { useBatchOptions, useCoachOptions } from '../shared/options';
import { date, titleCase } from '../../utils/format';

function SessionView({ s, onClose }) {
  return (
    <Modal open onClose={onClose} title={s.title} size="lg">
      <dl className="kv">
        <dt>Batch</dt><dd>{s.batch?.name}</dd>
        <dt>When</dt><dd>{date(s.date)} {s.startTime && `· ${s.startTime}–${s.endTime || ''}`}</dd>
        <dt>Coach</dt><dd>{s.coach?.name || '—'}</dd>
        <dt>Status</dt><dd><StatusBadge status={s.status} /></dd>
        <dt>Focus</dt><dd>{s.focus?.map(titleCase).join(', ') || '—'}</dd>
        <dt>Objectives</dt><dd>{s.objectives?.length ? <ul style={{ margin: 0, paddingLeft: 18 }}>{s.objectives.map((o) => <li key={o}>{o}</li>)}</ul> : '—'}</dd>
        <dt>Drills</dt><dd>{s.drills?.length ? <ul style={{ margin: 0, paddingLeft: 18 }}>{s.drills.map((d, i) => <li key={i}>{d.name}{d.durationMin ? ` (${d.durationMin} min)` : ''}{d.notes ? ` — ${d.notes}` : ''}</li>)}</ul> : '—'}</dd>
        {s.coachNotes !== undefined && <><dt>Coach notes</dt><dd style={{ whiteSpace: 'pre-wrap' }}>{s.coachNotes || '—'}</dd></>}
      </dl>
    </Modal>
  );
}

export default function TrainingPage() {
  useDocumentTitle('Training Activities');
  const { user } = useAuth();
  const [params, set] = useListParams();
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const q = useApiQuery('/training', params, { keepPrevious: true });
  const batches = useBatchOptions();
  const coaches = useCoachOptions();
  const remove = useApiMutation((id) => del(`/training/${id}`), { invalidate: ['/training'], success: 'Session deleted', onSuccess: () => setRemoving(null) });
  return (
    <>
      <PageHeader title="Training Activities" subtitle="Plan sessions, objectives and drills; record coach notes" breadcrumbs={[{ label: 'Portal', to: '/portal' }, { label: 'Training' }]} actions={<Button icon={Plus} onClick={() => setEditing({})}>New session</Button>} />
      <div className="card">
        <Toolbar>
          <SearchInput value={params.q} onChange={(q2) => set({ q: q2 })} placeholder="Search sessions…" />
          <select className="select" aria-label="Batch" value={params.batch || ''} onChange={(e) => set({ batch: e.target.value })}><option value="">All batches</option>{batches.data?.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}</select>
          {user.role !== 'coach' && <select className="select" aria-label="Coach" value={params.coach || ''} onChange={(e) => set({ coach: e.target.value })}><option value="">All coaches</option>{coaches.data?.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select>}
          <select className="select" aria-label="Status" value={params.status || ''} onChange={(e) => set({ status: e.target.value })}><option value="">All statuses</option>{['scheduled', 'completed', 'cancelled'].map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}</select>
          <input className="input" type="date" aria-label="From" value={params.from || ''} onChange={(e) => set({ from: e.target.value })} />
          <input className="input" type="date" aria-label="To" value={params.to || ''} onChange={(e) => set({ to: e.target.value })} />
        </Toolbar>
        <DataTable
          query={q}
          rows={q.data?.data}
          meta={q.data?.meta}
          onPage={(page) => set({ page }, { resetPage: false })}
          onRowClick={setViewing}
          empty={{ title: 'No training sessions', message: 'Create a session to plan objectives and drills.' }}
          columns={[
            { key: 'date', header: 'Date', render: (s) => <>{date(s.date)}<div className="cell-sub">{s.startTime ? `${s.startTime}–${s.endTime || ''}` : ''}</div></> },
            { key: 'title', header: 'Session', render: (s) => <><div className="cell-title">{s.title}</div><div className="chips-inline">{s.focus?.map((f) => <Badge key={f} tone="navy">{titleCase(f)}</Badge>)}</div></> },
            { key: 'batch', header: 'Batch', render: (s) => s.batch?.name },
            { key: 'coach', header: 'Coach', render: (s) => s.coach?.name || '—' },
            { key: 'drills', header: 'Drills', align: 'right', render: (s) => s.drills?.length || 0 },
            { key: 'status', header: 'Status', render: (s) => <StatusBadge status={s.status} /> },
            { key: 'a', header: '', render: (s) => (
              <div className="inline-actions" onClick={(e) => e.stopPropagation()}>
                <Button variant="ghost" size="sm" icon={Pencil} aria-label="Edit session" onClick={() => setEditing(s)} />
                <Button variant="ghost" size="sm" icon={Trash2} aria-label="Delete session" onClick={() => setRemoving(s)} />
              </div>
            ) },
          ]}
        />
      </div>
      <SessionFormModal open={Boolean(editing)} session={editing?._id ? editing : null} defaultBatch={params.batch} onClose={() => setEditing(null)} />
      {viewing && <SessionView s={viewing} onClose={() => setViewing(null)} />}
      <ConfirmDialog open={Boolean(removing)} onClose={() => setRemoving(null)} onConfirm={() => remove.mutate(removing._id)} loading={remove.isPending} title="Delete session?" message={`"${removing?.title}" will be deleted. Attendance already recorded against it is kept.`} confirmLabel="Delete" />
    </>
  );
}
