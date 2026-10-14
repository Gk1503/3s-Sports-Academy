import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useApiQuery } from '../../hooks/useApi';
import { useListParams } from '../../hooks/useListParams';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useAuth, hasRole } from '../../context/AuthContext';
import { PageHeader, SearchInput, Toolbar } from '../../components/ui/misc';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/Feedback';
import { BatchFormModal } from './BatchFormModal';
import { useCoachOptions, useProgramOptions } from '../shared/options';
import { DAYS, BATCH_STATUSES } from '../../utils/constants';
import { titleCase } from '../../utils/format';

export const daysLabel = (days = []) => DAYS.filter((d) => days.includes(d.value)).map((d) => d.label).join(', ') || '—';

export default function BatchesPage() {
  useDocumentTitle('Batches');
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params, set] = useListParams({ sort: 'name' });
  const [creating, setCreating] = useState(false);
  const q = useApiQuery('/batches', params, { keepPrevious: true });
  const coaches = useCoachOptions();
  const programs = useProgramOptions();
  return (
    <>
      <PageHeader title="Batches" subtitle="Training groups, schedules, coaches and rosters" breadcrumbs={[{ label: 'Portal', to: '/portal' }, { label: 'Batches' }]} actions={hasRole(user, 'admin') && <Button icon={Plus} onClick={() => setCreating(true)}>New batch</Button>} />
      <div className="card">
        <Toolbar>
          <SearchInput value={params.q} onChange={(q2) => set({ q: q2 })} placeholder="Search batches…" />
          <select className="select" aria-label="Status" value={params.status || ''} onChange={(e) => set({ status: e.target.value })}>
            <option value="">All statuses</option>
            {BATCH_STATUSES.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
          </select>
          {hasRole(user, 'admin', 'senior_coach') && (
            <select className="select" aria-label="Coach" value={params.coach || ''} onChange={(e) => set({ coach: e.target.value })}>
              <option value="">All coaches</option>
              {coaches.data?.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          )}
          <select className="select" aria-label="Day" value={params.day || ''} onChange={(e) => set({ day: e.target.value })}>
            <option value="">Any day</option>
            {DAYS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
          </select>
          <select className="select" aria-label="Program" value={params.program || ''} onChange={(e) => set({ program: e.target.value })}>
            <option value="">All programs</option>
            {programs.data?.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
          </select>
        </Toolbar>
        <DataTable
          query={q}
          rows={q.data?.data}
          meta={q.data?.meta}
          sort={params.sort}
          onSort={(sort) => set({ sort })}
          onPage={(page) => set({ page }, { resetPage: false })}
          onRowClick={(b) => navigate(`/portal/batches/${b._id}`)}
          empty={{ title: 'No batches found', message: hasRole(user, 'admin') ? 'Create a batch to start scheduling training.' : 'You are not assigned to any batches yet.' }}
          columns={[
            { key: 'name', header: 'Batch', sortKey: 'name', render: (b) => <><div className="cell-title">{b.name}</div><div className="cell-sub">{b.program?.title || 'No program'}</div></> },
            { key: 'schedule', header: 'Schedule', sortKey: 'startTime', render: (b) => <>{daysLabel(b.days)}<div className="cell-sub">{b.startTime ? `${b.startTime}–${b.endTime}` : 'Time not set'}</div></> },
            { key: 'coach', header: 'Coach', render: (b) => <>{b.coach?.name || <span className="muted">Unassigned</span>}{b.assistantCoaches?.length > 0 && <div className="cell-sub">+ {b.assistantCoaches.map((c) => c.name).join(', ')}</div>}</> },
            { key: 'location', header: 'Location', render: (b) => b.location || '—' },
            { key: 'enrolled', header: 'Enrolled', align: 'right', render: (b) => <span className="tabular">{b.enrolled} / {b.capacity}</span> },
            { key: 'status', header: 'Status', render: (b) => <StatusBadge status={b.status} /> },
          ]}
        />
      </div>
      <BatchFormModal open={creating} onClose={() => setCreating(false)} />
    </>
  );
}
