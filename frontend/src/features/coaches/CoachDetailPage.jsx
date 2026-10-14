import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Pencil, ClipboardCheck, Dumbbell, Activity, GraduationCap } from 'lucide-react';
import { useApiQuery } from '../../hooks/useApi';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useAuth, ROLE_LABELS } from '../../context/AuthContext';
import { PageHeader, StatCard, Avatar } from '../../components/ui/misc';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { ErrorState, PageLoader, StatusBadge, Badge } from '../../components/ui/Feedback';
import { CoachFormModal } from './CoachFormModal';
import { daysLabel } from '../batches/BatchesPage';
import { DAYS } from '../../utils/constants';
import { date, dateTime, titleCase } from '../../utils/format';

export default function CoachDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);
  const q = useApiQuery(`/coaches/${id}`);
  const c = q.data?.data;
  useDocumentTitle(c?.name || 'Coach');
  if (q.isLoading) return <PageLoader />;
  if (q.isError) return <ErrorState error={q.error} onRetry={q.refetch} />;
  const p = c.profile || {};
  return (
    <>
      <PageHeader title={c.name} breadcrumbs={[{ label: 'Portal', to: '/portal' }, { label: 'Coaches', to: '/portal/coaches' }, { label: c.name }]}
        actions={user.role === 'admin' && <Button variant="outline" icon={Pencil} onClick={() => setEditing(true)}>Edit coach</Button>} />
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="profile-head">
          <Avatar name={c.name} size="lg" />
          <div className="profile-head__meta">
            <h1>{c.name}</h1>
            <div className="row">
              <Badge tone="navy">{ROLE_LABELS[c.role]}</Badge>
              {c.isActive ? <Badge tone="success">Active</Badge> : <Badge>Inactive</Badge>}
              {(p.specializations || []).map((s) => <Badge key={s} tone="orange">{titleCase(s)}</Badge>)}
            </div>
          </div>
        </div>
      </div>
      <div className="stat-grid">
        <StatCard label="Students coached" value={c.totalStudents} icon={GraduationCap} />
        <StatCard label="Attendance records (30d)" value={c.activity.attendanceMarked} icon={ClipboardCheck} />
        <StatCard label="Training sessions (30d)" value={c.activity.sessions} icon={Dumbbell} />
        <StatCard label="Performance records (30d)" value={c.activity.perfRecords} icon={Activity} />
      </div>
      <div className="two-col" style={{ marginBottom: 16 }}>
        <section className="card"><div className="card__body">
          <h2 className="card__title" style={{ marginBottom: 12 }}>Details</h2>
          <dl className="kv">
            <dt>Username</dt><dd>@{c.username}</dd>
            <dt>Email</dt><dd>{c.email || '—'}</dd>
            <dt>Phone</dt><dd>{p.phone || '—'}</dd>
            <dt>Supervisor</dt><dd>{p.supervisor?.name || '—'}</dd>
            <dt>Joined</dt><dd>{date(p.joinedOn)}</dd>
            <dt>Employment</dt><dd>{p.employmentType ? titleCase(p.employmentType) : '—'}</dd>
            <dt>Public profile</dt><dd>{p.publicProfile?.name || 'Not linked'}</dd>
            <dt>Last sign-in</dt><dd>{dateTime(c.lastLoginAt)}</dd>
            {user.role === 'admin' && <><dt>Notes</dt><dd>{p.notes || '—'}</dd></>}
          </dl>
        </div></section>
        <section className="card"><div className="card__body">
          <h2 className="card__title" style={{ marginBottom: 12 }}>Availability</h2>
          {!p.availability?.length ? <p className="muted">No availability recorded.</p> : (
            <ul className="list-plain">{DAYS.filter((d) => p.availability.some((a) => a.day === d.value)).map((d) => (
              <li key={d.value} className="list-row" style={{ paddingInline: 0 }}><strong>{d.label}</strong><span>{p.availability.filter((a) => a.day === d.value).map((a) => `${a.start}–${a.end}`).join(', ')}</span></li>
            ))}</ul>
          )}
        </div></section>
      </div>
      <section className="card">
        <header className="card__header"><h2 className="card__title">Assigned batches</h2></header>
        <DataTable
          rows={c.batches}
          empty={{ title: 'No batches assigned' }}
          columns={[
            { key: 'name', header: 'Batch', render: (b) => <Link className="cell-title" to={`/portal/batches/${b._id}`}>{b.name}</Link> },
            { key: 'role', header: 'Role', render: (b) => (b.isLead ? 'Lead coach' : 'Assistant') },
            { key: 'schedule', header: 'Schedule', render: (b) => `${daysLabel(b.days)} ${b.startTime ? `· ${b.startTime}–${b.endTime}` : ''}` },
            { key: 'enrolled', header: 'Students', align: 'right', render: (b) => `${b.enrolled} / ${b.capacity}` },
            { key: 'status', header: 'Status', render: (b) => <StatusBadge status={b.status} /> },
          ]}
        />
      </section>
      <CoachFormModal open={editing} coach={c} onClose={() => setEditing(false)} />
    </>
  );
}
