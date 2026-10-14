import { useState } from 'react';
import { KeyRound, Plus, Pencil } from 'lucide-react';
import { useApiMutation, useApiQuery } from '../../hooks/useApi';
import { useListParams } from '../../hooks/useListParams';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useAuth, ROLE_LABELS } from '../../context/AuthContext';
import { patch, post } from '../../services/api';
import { PageHeader, SearchInput, Toolbar, Avatar } from '../../components/ui/misc';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input, Select, Checkbox } from '../../components/ui/Field';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Alert, Badge } from '../../components/ui/Feedback';
import { CredentialsModal } from '../shared/CredentialsModal';
import { ROLES } from '../../utils/constants';
import { dateTime } from '../../utils/format';

function UserForm({ user, onClose, onCreated }) {
  const [f, setF] = useState({ name: user?.name || '', email: user?.email || '', username: user?.username || '', role: user?.role || 'admin', isActive: user?.isActive ?? true });
  const [error, setError] = useState('');
  const save = useApiMutation((body) => (user ? patch(`/users/${user._id}`, body) : post('/users', body)), {
    invalidate: ['/users', '/coaches'], success: user ? 'User updated' : 'User created',
    onSuccess: (r) => { onClose(); if (!user) onCreated({ username: r.user.username, tempPassword: r.tempPassword }); },
    onError: (e) => setError(e.details?.map((d) => d.message).join(', ') || e.message),
  });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const submit = () => save.mutate(user ? { name: f.name, email: f.email || null, role: f.role, isActive: f.isActive } : { name: f.name, email: f.email || undefined, username: f.username, role: f.role });
  return (
    <Modal open onClose={onClose} title={user ? `Edit ${user.name}` : 'New user'} footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button loading={save.isPending} onClick={submit}>Save</Button></>}>
      {error && <div style={{ marginBottom: 12 }}><Alert tone="danger">{error}</Alert></div>}
      <div className="stack">
        <Alert>Create coach accounts from <strong>Coaches</strong> and student logins from the student's profile, so their profiles are linked. Use this page for administrators and role changes.</Alert>
        <Input label="Full name" required value={f.name} onChange={set('name')} />
        <Input label="Email" type="email" value={f.email} onChange={set('email')} />
        {!user && <Input label="Username" required value={f.username} onChange={set('username')} hint="A temporary password will be generated" />}
        <Select label="Role" value={f.role} onChange={set('role')} options={ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r] }))} hint={user ? 'Changing the role signs the user out of active sessions' : undefined} />
        {user && <Checkbox label="Account active" checked={f.isActive} onChange={set('isActive')} />}
      </div>
    </Modal>
  );
}

export default function UsersPage() {
  useDocumentTitle('User Management');
  const { user: me } = useAuth();
  const [params, set] = useListParams();
  const [editing, setEditing] = useState(null);
  const [resetting, setResetting] = useState(null);
  const [creds, setCreds] = useState(null);
  const q = useApiQuery('/users', params, { keepPrevious: true });
  const reset = useApiMutation((u) => post(`/users/${u._id}/reset-password`), { onSuccess: (r, u) => { setResetting(null); setCreds({ username: u.username, tempPassword: r.tempPassword }); } });
  return (
    <>
      <PageHeader title="User Management" subtitle="Portal accounts, roles and access" breadcrumbs={[{ label: 'Portal', to: '/portal' }, { label: 'Users' }]} actions={<Button icon={Plus} onClick={() => setEditing({})}>New user</Button>} />
      <div className="card">
        <Toolbar>
          <SearchInput value={params.q} onChange={(q2) => set({ q: q2 })} placeholder="Search name, username, email…" />
          <select className="select" aria-label="Role" value={params.role || ''} onChange={(e) => set({ role: e.target.value })}><option value="">All roles</option>{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}</select>
          <select className="select" aria-label="Status" value={params.isActive || ''} onChange={(e) => set({ isActive: e.target.value })}><option value="">All</option><option value="true">Active</option><option value="false">Inactive</option></select>
        </Toolbar>
        <DataTable query={q} rows={q.data?.data} meta={q.data?.meta} sort={params.sort} onSort={(sort) => set({ sort })} onPage={(page) => set({ page }, { resetPage: false })} empty={{ title: 'No users found' }}
          columns={[
            { key: 'name', header: 'User', sortKey: 'name', render: (u) => <div className="row" style={{ flexWrap: 'nowrap' }}><Avatar name={u.name} /><div><div className="cell-title">{u.name}{u._id === me.id && ' (you)'}</div><div className="cell-sub">@{u.username}{u.email ? ` · ${u.email}` : ''}</div></div></div> },
            { key: 'role', header: 'Role', sortKey: 'role', render: (u) => <Badge tone="navy">{ROLE_LABELS[u.role]}</Badge> },
            { key: 'status', header: 'Status', render: (u) => <>{u.isActive ? <Badge tone="success">Active</Badge> : <Badge>Inactive</Badge>}{u.mustChangePassword && <div className="cell-sub">Must change password</div>}</> },
            { key: 'lastLoginAt', header: 'Last sign-in', sortKey: 'lastLoginAt', render: (u) => dateTime(u.lastLoginAt) },
            { key: 'a', header: '', render: (u) => <div className="inline-actions"><Button variant="ghost" size="sm" icon={Pencil} aria-label="Edit user" onClick={() => setEditing(u)} /><Button variant="ghost" size="sm" icon={KeyRound} aria-label="Reset password" onClick={() => setResetting(u)} /></div> },
          ]} />
      </div>
      {editing && <UserForm user={editing._id ? editing : null} onClose={() => setEditing(null)} onCreated={setCreds} />}
      <ConfirmDialog open={Boolean(resetting)} onClose={() => setResetting(null)} onConfirm={() => reset.mutate(resetting)} loading={reset.isPending} tone="primary" title="Reset password?" message={`A new temporary password will be generated for ${resetting?.name}. They will be signed out everywhere and must choose a new password.`} confirmLabel="Reset password" />
      <CredentialsModal creds={creds} onClose={() => setCreds(null)} />
    </>
  );
}
