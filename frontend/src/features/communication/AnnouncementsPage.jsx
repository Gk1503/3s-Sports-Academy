import { useState } from 'react';
import { Megaphone, Plus, Pencil, Trash2, Pin } from 'lucide-react';
import { useApiMutation, useApiQuery } from '../../hooks/useApi';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useAuth } from '../../context/AuthContext';
import { del, patch, post } from '../../services/api';
import { PageHeader } from '../../components/ui/misc';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input, Textarea, Checkbox } from '../../components/ui/Field';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Alert, Badge, EmptyState, ErrorState, PageLoader } from '../../components/ui/Feedback';
import { useBatchOptions } from '../shared/options';
import { ROLES } from '../../utils/constants';
import { dateTime, titleCase } from '../../utils/format';

const localDT = (v) => (v ? new Date(new Date(v).getTime() - new Date(v).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');

function AnnouncementForm({ item, onClose }) {
  const batches = useBatchOptions();
  const [f, setF] = useState({
    title: item?.title || '', body: item?.body || '', roles: item?.audience?.roles || [], batches: (item?.audience?.batches || []).map((b) => b._id || b),
    isPublic: item?.isPublic || false, pinned: item?.pinned || false, publishAt: localDT(item?.publishAt), expiresAt: localDT(item?.expiresAt), notify: !item,
  });
  const [error, setError] = useState('');
  const toggle = (k, v) => setF((x) => ({ ...x, [k]: x[k].includes(v) ? x[k].filter((y) => y !== v) : [...x[k], v] }));
  const save = useApiMutation((body) => (item ? patch(`/announcements/${item._id}`, body) : post('/announcements', body)), {
    invalidate: ['/announcements', '/notifications', '/public'],
    success: item ? 'Announcement updated' : 'Announcement published',
    onSuccess: onClose,
    onError: (e) => setError(e.details?.map((d) => d.message).join(', ') || e.message),
  });
  const submit = () => {
    if (f.title.trim().length < 3 || f.body.trim().length < 3) return setError('Title and message are required');
    save.mutate({
      title: f.title, body: f.body, audience: { roles: f.roles, batches: f.batches }, isPublic: f.isPublic, pinned: f.pinned,
      publishAt: f.publishAt ? new Date(f.publishAt).toISOString() : undefined, expiresAt: f.expiresAt ? new Date(f.expiresAt).toISOString() : null, notify: f.notify,
    });
  };
  return (
    <Modal open onClose={onClose} title={item ? 'Edit announcement' : 'New announcement'} size="lg" footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button loading={save.isPending} onClick={submit}>{item ? 'Save' : 'Publish'}</Button></>}>
      {error && <div style={{ marginBottom: 12 }}><Alert tone="danger">{error}</Alert></div>}
      <div className="stack">
        <Input label="Title" required value={f.title} onChange={(e) => setF((x) => ({ ...x, title: e.target.value }))} />
        <Textarea label="Message" required rows={5} value={f.body} onChange={(e) => setF((x) => ({ ...x, body: e.target.value }))} />
        <div className="field">
          <span className="field__label">Audience — roles</span>
          <div className="chip-group">{ROLES.map((r) => <button key={r} type="button" className="chip" aria-pressed={f.roles.includes(r)} onClick={() => toggle('roles', r)}>{titleCase(r)}</button>)}</div>
          <span className="field__hint">None selected = everyone with a portal account</span>
        </div>
        <div className="field">
          <span className="field__label">Audience — batches</span>
          <div className="chip-group">{batches.data?.map((b) => <button key={b._id} type="button" className="chip" aria-pressed={f.batches.includes(b._id)} onClick={() => toggle('batches', b._id)}>{b.name}</button>)}</div>
          <span className="field__hint">None selected = all batches. Athletes and coaches see only announcements for their batches.</span>
        </div>
        <div className="form-grid">
          <Input label="Publish at" type="datetime-local" hint="Leave blank to publish now" value={f.publishAt} onChange={(e) => setF((x) => ({ ...x, publishAt: e.target.value }))} />
          <Input label="Expires at" type="datetime-local" value={f.expiresAt} onChange={(e) => setF((x) => ({ ...x, expiresAt: e.target.value }))} />
        </div>
        <div className="row">
          <Checkbox label="Pin to top" checked={f.pinned} onChange={(e) => setF((x) => ({ ...x, pinned: e.target.checked }))} />
          <Checkbox label="Also show on the public website" checked={f.isPublic} onChange={(e) => setF((x) => ({ ...x, isPublic: e.target.checked }))} />
          {!item && <Checkbox label="Send a notification now" checked={f.notify} onChange={(e) => setF((x) => ({ ...x, notify: e.target.checked }))} />}
        </div>
      </div>
    </Modal>
  );
}

function Feed() {
  const q = useApiQuery('/announcements/feed');
  if (q.isLoading) return <PageLoader />;
  if (q.isError) return <ErrorState error={q.error} onRetry={q.refetch} />;
  if (!q.data.data.length) return <EmptyState icon={Megaphone} title="No announcements right now" />;
  return (
    <div className="stack">
      {q.data.data.map((a) => (
        <article key={a._id} className="card"><div className="card__body">
          <div className="row row--between"><h2 className="card__title">{a.pinned && <Pin size={14} aria-label="Pinned" style={{ color: 'var(--orange-500)', marginRight: 6 }} />}{a.title}</h2><span className="cell-sub">{dateTime(a.publishAt)}</span></div>
          <p style={{ whiteSpace: 'pre-wrap', margin: '8px 0 0' }}>{a.body}</p>
        </div></article>
      ))}
    </div>
  );
}

export default function AnnouncementsPage() {
  useDocumentTitle('Announcements');
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const q = useApiQuery('/announcements', { page }, { enabled: isAdmin, keepPrevious: true });
  const remove = useApiMutation((id) => del(`/announcements/${id}`), { invalidate: ['/announcements', '/public'], success: 'Announcement deleted', onSuccess: () => setRemoving(null) });
  return (
    <>
      <PageHeader title="Announcements" breadcrumbs={[{ label: 'Portal', to: '/portal' }, { label: 'Announcements' }]} actions={isAdmin && <Button icon={Plus} onClick={() => setEditing({})}>New announcement</Button>} />
      {!isAdmin ? <Feed /> : (
        <div className="card">
          <DataTable query={q} rows={q.data?.data} meta={q.data?.meta} onPage={setPage} empty={{ title: 'No announcements yet' }}
            columns={[
              { key: 'title', header: 'Announcement', render: (a) => <><div className="cell-title">{a.pinned && <Pin size={12} style={{ color: 'var(--orange-500)', marginRight: 4 }} />}{a.title}</div><div className="cell-sub">{a.body.slice(0, 90)}{a.body.length > 90 ? '…' : ''}</div></> },
              { key: 'audience', header: 'Audience', render: (a) => <div className="chips-inline">{a.audience.roles.length ? a.audience.roles.map((r) => <Badge key={r}>{titleCase(r)}</Badge>) : <Badge>Everyone</Badge>}{a.audience.batches.map((b) => <Badge key={b._id} tone="orange">{b.name}</Badge>)}</div> },
              { key: 'publishAt', header: 'Published', render: (a) => <>{dateTime(a.publishAt)}{a.expiresAt && <div className="cell-sub">until {dateTime(a.expiresAt)}</div>}</> },
              { key: 'public', header: 'Website', render: (a) => (a.isPublic ? <Badge tone="success">Public</Badge> : <Badge>Portal only</Badge>) },
              { key: 'x', header: '', render: (a) => <div className="inline-actions"><Button variant="ghost" size="sm" icon={Pencil} aria-label="Edit" onClick={() => setEditing(a)} /><Button variant="ghost" size="sm" icon={Trash2} aria-label="Delete" onClick={() => setRemoving(a)} /></div> },
            ]} />
        </div>
      )}
      {editing && <AnnouncementForm item={editing._id ? editing : null} onClose={() => setEditing(null)} />}
      <ConfirmDialog open={Boolean(removing)} onClose={() => setRemoving(null)} onConfirm={() => remove.mutate(removing._id)} loading={remove.isPending} title="Delete announcement?" message={`"${removing?.title}" will be removed.`} confirmLabel="Delete" />
    </>
  );
}
