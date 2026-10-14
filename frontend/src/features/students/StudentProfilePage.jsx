import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Pencil, UserPlus, Plus, X, KeyRound } from 'lucide-react';
import { useApiMutation, useApiQuery } from '../../hooks/useApi';
import { useAuth, hasRole } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { del, post } from '../../services/api';
import { PageHeader, Tabs, Avatar } from '../../components/ui/misc';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input, Select } from '../../components/ui/Field';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { ErrorState, PageLoader, StatusBadge, Badge } from '../../components/ui/Feedback';
import { StudentFormModal } from './StudentFormModal';
import { CredentialsModal } from '../shared/CredentialsModal';
import { useBatchOptions } from '../shared/options';
import { AttendanceHistory } from '../attendance/AttendanceHistory';
import { StudentFees } from '../fees/StudentFees';
import { PaymentModal } from '../fees/PaymentModal';
import { StudentTraining } from '../training/StudentTraining';
import { StudentPerformance } from '../performance/StudentPerformance';
import { StudentMatches } from '../matches/StudentMatches';
import { ageFrom, date, dateTime, fullName, titleCase } from '../../utils/format';

function Overview({ s, canManageBatches, isAdmin, onCreds }) {
  const [adding, setAdding] = useState(false);
  const [batch, setBatch] = useState('');
  const [removing, setRemoving] = useState(null);
  const [account, setAccount] = useState(false);
  const [username, setUsername] = useState('');
  const batches = useBatchOptions(canManageBatches);
  const enroll = useApiMutation(() => post(`/students/${s._id}/enrollments`, { batch }), { invalidate: ['/students', '/batches'], success: 'Added to batch', onSuccess: () => { setAdding(false); setBatch(''); } });
  const unenroll = useApiMutation((b) => del(`/batches/${b}/students/${s._id}`), { invalidate: ['/students', '/batches'], success: 'Removed from batch', onSuccess: () => setRemoving(null) });
  const createAccount = useApiMutation(() => post(`/students/${s._id}/account`, { username }), { invalidate: ['/students'], onSuccess: (r) => { setAccount(false); onCreds(r); } });
  const contact = (c) => (c?.name || c?.phone ? `${c.name || ''}${c.relation ? ` (${c.relation})` : ''}${c.phone ? ` · ${c.phone}` : ''}` : '—');
  return (
    <div className="two-col">
      <section className="card"><div className="card__body">
        <h2 className="card__title" style={{ marginBottom: 12 }}>Details</h2>
        <dl className="kv">
          <dt>Date of birth</dt><dd>{s.dateOfBirth ? `${date(s.dateOfBirth)} (age ${ageFrom(s.dateOfBirth)})` : '—'}</dd>
          <dt>Gender</dt><dd>{titleCase(s.gender || '—')}</dd>
          <dt>Phone</dt><dd>{s.phone || '—'}</dd>
          <dt>Email</dt><dd>{s.email || '—'}</dd>
          {s.address !== undefined && <><dt>Address</dt><dd>{s.address || '—'}</dd></>}
          <dt>Guardian</dt><dd>{contact(s.guardian)}</dd>
          <dt>Emergency contact</dt><dd>{contact(s.emergencyContact)}</dd>
          <dt>Medical notes</dt><dd>{s.medicalNotes || '—'}</dd>
          {s.notes !== undefined && <><dt>Internal notes</dt><dd>{s.notes || '—'}</dd></>}
        </dl>
      </div></section>
      <div className="stack" style={{ marginTop: 0 }}>
        <section className="card"><div className="card__body">
          <h2 className="card__title" style={{ marginBottom: 12 }}>Cricket profile</h2>
          <dl className="kv">
            <dt>Playing role</dt><dd>{s.playingRole ? titleCase(s.playingRole) : '—'}</dd>
            <dt>Batting</dt><dd>{s.battingStyle ? `${titleCase(s.battingStyle)}-handed` : '—'}</dd>
            <dt>Bowling</dt><dd>{s.bowlingStyle ? titleCase(s.bowlingStyle) : '—'}</dd>
            <dt>Program</dt><dd>{s.program?.title || '—'}</dd>
            <dt>Enrolled</dt><dd>{date(s.enrollmentDate)}</dd>
          </dl>
        </div></section>
        <section className="card">
          <header className="card__header"><h2 className="card__title">Batches</h2>{canManageBatches && <Button size="sm" variant="outline" icon={Plus} onClick={() => setAdding(true)}>Add to batch</Button>}</header>
          {s.batches.length === 0 ? <p className="empty-inline">Not assigned to a batch.</p> : (
            <ul className="list-plain">{s.batches.map((b) => (
              <li key={b._id} className="list-row"><a href={`/portal/batches/${b._id}`} className="cell-title">{b.name}</a>{canManageBatches && <Button variant="ghost" size="sm" icon={X} aria-label={`Remove from ${b.name}`} onClick={() => setRemoving(b)} />}</li>
            ))}</ul>
          )}
        </section>
        {isAdmin && (
          <section className="card"><div className="card__body">
            <h2 className="card__title" style={{ marginBottom: 12 }}>Portal access</h2>
            {s.user ? (
              <dl className="kv"><dt>Username</dt><dd>{s.user.username}</dd><dt>Status</dt><dd>{s.user.isActive ? <Badge tone="success">Active</Badge> : <Badge>Disabled</Badge>}</dd><dt>Last sign-in</dt><dd>{dateTime(s.user.lastLoginAt)}</dd></dl>
            ) : (
              <><p className="muted" style={{ fontSize: 'var(--fs-sm)' }}>No login yet.</p><Button size="sm" icon={UserPlus} onClick={() => setAccount(true)}>Create login</Button></>
            )}
          </div></section>
        )}
      </div>
      <Modal open={adding} onClose={() => setAdding(false)} title="Add to batch" footer={<><Button variant="outline" onClick={() => setAdding(false)}>Cancel</Button><Button disabled={!batch} loading={enroll.isPending} onClick={() => enroll.mutate()}>Add</Button></>}>
        <Select label="Batch" placeholder="Choose a batch" value={batch} onChange={(e) => setBatch(e.target.value)} options={(batches.data || []).filter((b) => !s.batches.some((x) => x._id === b._id)).map((b) => ({ value: b._id, label: b.name }))} />
      </Modal>
      <Modal open={account} onClose={() => setAccount(false)} title="Create portal login" footer={<><Button variant="outline" onClick={() => setAccount(false)}>Cancel</Button><Button icon={KeyRound} disabled={!/^[a-z0-9._-]{3,40}$/i.test(username)} loading={createAccount.isPending} onClick={() => createAccount.mutate()}>Create</Button></>}>
        <Input label="Username" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} hint="A temporary password will be generated" />
      </Modal>
      <ConfirmDialog open={Boolean(removing)} onClose={() => setRemoving(null)} onConfirm={() => unenroll.mutate(removing._id)} loading={unenroll.isPending} title="Remove from batch?" message={`${s.firstName} will be removed from ${removing?.name}. Their attendance history is kept.`} confirmLabel="Remove" />
    </div>
  );
}

export default function StudentProfilePage({ self }) {
  const { id } = useParams();
  const { user } = useAuth();
  const [sp, setSp] = useSearchParams();
  const tab = sp.get('tab') || 'overview';
  const [editing, setEditing] = useState(false);
  const [creds, setCreds] = useState(null);
  const [paying, setPaying] = useState(null);
  const q = useApiQuery(self ? '/students/me' : `/students/${id}`);
  const s = q.data?.data;
  useDocumentTitle(s ? fullName(s) : 'Student');
  const isAdmin = hasRole(user, 'admin');

  if (q.isLoading) return <PageLoader />;
  if (q.isError) return <ErrorState error={q.error} onRetry={q.refetch} />;

  const tabs = [
    { value: 'overview', label: 'Overview' },
    { value: 'attendance', label: 'Attendance' },
    ...(isAdmin || user.role === 'athlete' ? [{ value: 'fees', label: 'Fees' }] : []),
    { value: 'training', label: 'Training' },
    { value: 'performance', label: 'Performance' },
    { value: 'matches', label: 'Matches' },
  ];
  return (
    <>
      <PageHeader
        title={self ? 'My Profile' : fullName(s)}
        breadcrumbs={self ? [{ label: 'Portal', to: '/portal' }, { label: 'My Profile' }] : [{ label: 'Portal', to: '/portal' }, { label: 'Students', to: '/portal/students' }, { label: fullName(s) }]}
        actions={isAdmin && <Button icon={Pencil} variant="outline" onClick={() => setEditing(true)}>Edit student</Button>}
      />
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="profile-head">
          <Avatar name={fullName(s)} src={s.photo?.url} size="lg" />
          <div className="profile-head__meta">
            <h1>{fullName(s)}</h1>
            <div className="row">
              <Badge tone="navy">{s.studentCode}</Badge>
              <StatusBadge status={s.status} />
              {s.playingRole && <Badge>{titleCase(s.playingRole)}</Badge>}
              {s.batches.map((b) => <Badge key={b._id} tone="orange">{b.name}</Badge>)}
            </div>
          </div>
        </div>
      </div>
      <Tabs tabs={tabs} value={tab} onChange={(t) => setSp(t === 'overview' ? {} : { tab: t }, { replace: true })} label="Student sections" />
      {tab === 'overview' && <Overview s={s} canManageBatches={!self && hasRole(user, 'admin', 'senior_coach')} isAdmin={isAdmin} onCreds={setCreds} />}
      {tab === 'attendance' && <AttendanceHistory studentId={s._id} />}
      {tab === 'fees' && <StudentFees studentId={self ? undefined : s._id} onPay={isAdmin ? setPaying : undefined} />}
      {tab === 'training' && <StudentTraining studentId={s._id} />}
      {tab === 'performance' && <StudentPerformance studentId={s._id} />}
      {tab === 'matches' && <StudentMatches studentId={self ? undefined : s._id} />}
      {isAdmin && <StudentFormModal open={editing} student={s} onClose={() => setEditing(false)} onSaved={() => setEditing(false)} />}
      <CredentialsModal creds={creds} onClose={() => setCreds(null)} />
      {paying && <PaymentModal assignment={paying} onClose={() => setPaying(null)} />}
    </>
  );
}
