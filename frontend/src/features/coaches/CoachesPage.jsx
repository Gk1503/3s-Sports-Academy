import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useApiQuery } from '../../hooks/useApi';
import { useListParams } from '../../hooks/useListParams';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useAuth, hasRole, ROLE_LABELS } from '../../context/AuthContext';
import { PageHeader, SearchInput, Toolbar, Avatar } from '../../components/ui/misc';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Feedback';
import { CoachFormModal } from './CoachFormModal';
import { CredentialsModal } from '../shared/CredentialsModal';
import { SPECIALIZATIONS } from '../../utils/constants';
import { titleCase } from '../../utils/format';

export default function CoachesPage() {
  useDocumentTitle('Coaches');
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params, set] = useListParams();
  const [creating, setCreating] = useState(false);
  const [creds, setCreds] = useState(null);
  const q = useApiQuery('/coaches', params, { keepPrevious: true });
  return (
    <>
      <PageHeader title="Coaches" subtitle={user.role === 'admin' ? 'Coach accounts, specializations and assignments' : 'Coaches you supervise'} breadcrumbs={[{ label: 'Portal', to: '/portal' }, { label: 'Coaches' }]}
        actions={hasRole(user, 'admin') && <Button icon={Plus} onClick={() => setCreating(true)}>Add coach</Button>} />
      <div className="card">
        <Toolbar>
          <SearchInput value={params.q} onChange={(q2) => set({ q: q2 })} placeholder="Search coaches…" />
          <select className="select" aria-label="Specialization" value={params.specialization || ''} onChange={(e) => set({ specialization: e.target.value })}>
            <option value="">All specializations</option>
            {SPECIALIZATIONS.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
          </select>
          <select className="select" aria-label="Role" value={params.role || ''} onChange={(e) => set({ role: e.target.value })}>
            <option value="">All roles</option>
            <option value="coach">Coach</option>
            <option value="senior_coach">Senior Coach</option>
          </select>
          <select className="select" aria-label="Status" value={params.isActive || ''} onChange={(e) => set({ isActive: e.target.value })}>
            <option value="">Active & inactive</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </Toolbar>
        <DataTable
          query={q}
          rows={q.data?.data}
          meta={q.data?.meta}
          onPage={(page) => set({ page }, { resetPage: false })}
          onRowClick={(c) => navigate(`/portal/coaches/${c._id}`)}
          empty={{ title: 'No coaches found' }}
          columns={[
            { key: 'name', header: 'Coach', render: (c) => <div className="row" style={{ flexWrap: 'nowrap' }}><Avatar name={c.name} /><div><div className="cell-title">{c.name}</div><div className="cell-sub">@{c.username}</div></div></div> },
            { key: 'role', header: 'Role', render: (c) => ROLE_LABELS[c.role] },
            { key: 'spec', header: 'Specializations', render: (c) => <div className="chips-inline">{c.profile?.specializations?.length ? c.profile.specializations.map((s) => <Badge key={s} tone="navy">{titleCase(s)}</Badge>) : '—'}</div> },
            { key: 'supervisor', header: 'Supervisor', render: (c) => c.profile?.supervisor?.name || '—' },
            { key: 'batches', header: 'Active batches', align: 'right', render: (c) => c.activeBatches },
            { key: 'status', header: 'Status', render: (c) => (c.isActive ? <Badge tone="success">Active</Badge> : <Badge>Inactive</Badge>) },
          ]}
        />
      </div>
      <CoachFormModal open={creating} onClose={() => setCreating(false)} onCreated={(r) => setCreds({ username: r.username, tempPassword: r.tempPassword })} />
      <CredentialsModal creds={creds} onClose={() => setCreds(null)} />
    </>
  );
}
