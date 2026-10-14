import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useApiQuery } from '../../hooks/useApi';
import { useListParams } from '../../hooks/useListParams';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useAuth, hasRole } from '../../context/AuthContext';
import { downloadCSV } from '../../services/api';
import { PageHeader, SearchInput, Toolbar, Avatar } from '../../components/ui/misc';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/Feedback';
import { useBatchOptions, useProgramOptions } from '../shared/options';
import { StudentFormModal } from './StudentFormModal';
import { CredentialsModal } from '../shared/CredentialsModal';
import { STUDENT_STATUSES } from '../../utils/constants';
import { ageFrom, date, fullName, titleCase } from '../../utils/format';

export default function StudentsPage() {
  useDocumentTitle('Students');
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params, set] = useListParams({ sort: 'firstName' });
  const [creating, setCreating] = useState(false);
  const [creds, setCreds] = useState(null);
  const query = useApiQuery('/students', params, { keepPrevious: true });
  const batches = useBatchOptions();
  const programs = useProgramOptions(hasRole(user, 'admin', 'senior_coach', 'coach'));
  const isAdmin = hasRole(user, 'admin');

  const columns = [
    { key: 'name', header: 'Student', sortKey: 'firstName', render: (s) => (
      <div className="row" style={{ flexWrap: 'nowrap' }}>
        <Avatar name={fullName(s)} src={s.photo?.url} />
        <div><div className="cell-title">{fullName(s)}</div><div className="cell-sub">{s.studentCode}</div></div>
      </div>
    ) },
    { key: 'age', header: 'Age', render: (s) => ageFrom(s.dateOfBirth) ?? '—' },
    { key: 'role', header: 'Role', render: (s) => (s.playingRole ? titleCase(s.playingRole) : '—') },
    { key: 'program', header: 'Program', render: (s) => s.program?.title || '—' },
    { key: 'batches', header: 'Batches', render: (s) => (s.batches.length ? s.batches.map((b) => b.name).join(', ') : <span className="muted">Unassigned</span>) },
    { key: 'enrollmentDate', header: 'Enrolled', sortKey: 'enrollmentDate', render: (s) => date(s.enrollmentDate) },
    { key: 'status', header: 'Status', render: (s) => <StatusBadge status={s.status} /> },
  ];

  return (
    <>
      <PageHeader
        title="Students"
        subtitle={isAdmin ? 'All academy students' : 'Students in the batches you coach'}
        breadcrumbs={[{ label: 'Portal', to: '/portal' }, { label: 'Students' }]}
        actions={
          <>
            {hasRole(user, 'admin', 'senior_coach') && (
              <Button variant="outline" icon={Download} onClick={() => downloadCSV('/students', params, 'students.csv').catch((e) => toast.error(e.message))}>Export CSV</Button>
            )}
            {isAdmin && <Button icon={Plus} onClick={() => setCreating(true)}>Add student</Button>}
          </>
        }
      />
      <div className="card">
        <Toolbar>
          <SearchInput value={params.q} onChange={(q) => set({ q })} placeholder="Search name, code or guardian…" />
          <select className="select" aria-label="Filter by status" value={params.status || ''} onChange={(e) => set({ status: e.target.value })}>
            <option value="">All statuses</option>
            {STUDENT_STATUSES.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
          </select>
          <select className="select" aria-label="Filter by batch" value={params.batch || ''} onChange={(e) => set({ batch: e.target.value })}>
            <option value="">All batches</option>
            {batches.data?.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
          </select>
          <select className="select" aria-label="Filter by program" value={params.program || ''} onChange={(e) => set({ program: e.target.value })}>
            <option value="">All programs</option>
            {programs.data?.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
          </select>
        </Toolbar>
        <DataTable
          columns={columns}
          rows={query.data?.data}
          query={query}
          meta={query.data?.meta}
          sort={params.sort}
          onSort={(sort) => set({ sort })}
          onPage={(page) => set({ page }, { resetPage: false })}
          onRowClick={(s) => navigate(`/portal/students/${s._id}`)}
          empty={{ title: 'No students found', message: params.q || params.status || params.batch ? 'Try clearing the filters.' : isAdmin ? 'Add your first student to get started.' : 'No students are assigned to your batches yet.' }}
        />
      </div>
      <StudentFormModal
        open={creating}
        onClose={() => setCreating(false)}
        onSaved={(res) => {
          setCreating(false);
          if (res.tempPassword) setCreds({ username: res.username, tempPassword: res.tempPassword });
          else navigate(`/portal/students/${res.student._id}`);
        }}
      />
      <CredentialsModal creds={creds} onClose={() => setCreds(null)} />
    </>
  );
}
