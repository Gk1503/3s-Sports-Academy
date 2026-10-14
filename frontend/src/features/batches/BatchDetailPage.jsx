import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ClipboardCheck, Pencil, Trash2, UserPlus, X } from 'lucide-react';
import { useApiMutation, useApiQuery } from '../../hooks/useApi';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useAuth, hasRole } from '../../context/AuthContext';
import { del, post } from '../../services/api';
import { PageHeader, Avatar } from '../../components/ui/misc';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { ErrorState, PageLoader, StatusBadge } from '../../components/ui/Feedback';
import { StudentPicker } from '../shared/StudentPicker';
import { useStudentOptions } from '../shared/options';
import { BatchFormModal } from './BatchFormModal';
import { daysLabel } from './BatchesPage';
import { ageFrom, date, fullName, titleCase } from '../../utils/format';

export default function BatchDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const q = useApiQuery(`/batches/${id}`);
  const b = q.data?.data;
  useDocumentTitle(b?.name || 'Batch');
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [selected, setSelected] = useState([]);
  const [removing, setRemoving] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const canManage = hasRole(user, 'admin', 'senior_coach');
  const students = useStudentOptions(adding);
  const add = useApiMutation(() => post(`/batches/${id}/students`, { students: selected }), {
    invalidate: ['/batches', '/students'],
    onSuccess: (r) => {
      setAdding(false);
      setSelected([]);
      if (r.added.length) toast.success(`${r.added.length} student(s) added`);
      r.errors.forEach((e) => toast.error(e.message));
    },
  });
  const remove = useApiMutation((sid) => del(`/batches/${id}/students/${sid}`), { invalidate: ['/batches', '/students'], success: 'Student removed from batch', onSuccess: () => setRemoving(null) });
  const destroy = useApiMutation(() => del(`/batches/${id}`), { invalidate: ['/batches'], success: 'Batch deleted', onSuccess: () => navigate('/portal/batches') });

  if (q.isLoading) return <PageLoader />;
  if (q.isError) return <ErrorState error={q.error} onRetry={q.refetch} />;
  const full = b.enrolled >= b.capacity;
  return (
    <>
      <PageHeader
        title={b.name}
        subtitle={b.program?.title}
        breadcrumbs={[{ label: 'Portal', to: '/portal' }, { label: 'Batches', to: '/portal/batches' }, { label: b.name }]}
        actions={
          <>
            <Button variant="outline" icon={ClipboardCheck} to={`/portal/attendance?batch=${b._id}`}>Attendance</Button>
            {canManage && <Button variant="outline" icon={Pencil} onClick={() => setEditing(true)}>{user.role === 'admin' ? 'Edit' : 'Edit schedule'}</Button>}
            {user.role === 'admin' && <Button variant="ghost" icon={Trash2} aria-label="Delete batch" onClick={() => setDeleting(true)} />}
          </>
        }
      />
      <div className="two-col" style={{ marginBottom: 16 }}>
        <section className="card"><div className="card__body">
          <dl className="kv">
            <dt>Status</dt><dd><StatusBadge status={b.status} /></dd>
            <dt>Schedule</dt><dd>{daysLabel(b.days)} {b.startTime && `· ${b.startTime}–${b.endTime}`}</dd>
            <dt>Location</dt><dd>{b.location || '—'}</dd>
            <dt>Dates</dt><dd>{b.startDate ? `${date(b.startDate)} – ${b.endDate ? date(b.endDate) : 'ongoing'}` : '—'}</dd>
          </dl>
        </div></section>
        <section className="card"><div className="card__body">
          <dl className="kv">
            <dt>Lead coach</dt><dd>{b.coach?.name || '—'}</dd>
            <dt>Assistants</dt><dd>{b.assistantCoaches?.map((c) => c.name).join(', ') || '—'}</dd>
            <dt>Enrollment</dt><dd className="tabular">{b.enrolled} / {b.capacity}{full && ' (full)'}</dd>
            {b.description && <><dt>Notes</dt><dd>{b.description}</dd></>}
          </dl>
        </div></section>
      </div>
      <section className="card">
        <header className="card__header">
          <h2 className="card__title">Roster ({b.enrolled})</h2>
          {canManage && <Button size="sm" icon={UserPlus} disabled={full} title={full ? 'Batch is at capacity' : undefined} onClick={() => setAdding(true)}>Add students</Button>}
        </header>
        <DataTable
          rows={b.roster}
          onRowClick={(s) => navigate(`/portal/students/${s._id}`)}
          empty={{ title: 'No students in this batch yet' }}
          columns={[
            { key: 'name', header: 'Student', render: (s) => <div className="row" style={{ flexWrap: 'nowrap' }}><Avatar name={fullName(s)} src={s.photo?.url} /><div><div className="cell-title">{fullName(s)}</div><div className="cell-sub">{s.studentCode}</div></div></div> },
            { key: 'age', header: 'Age', render: (s) => ageFrom(s.dateOfBirth) ?? '—' },
            { key: 'role', header: 'Role', render: (s) => (s.playingRole ? titleCase(s.playingRole) : '—') },
            { key: 'since', header: 'In batch since', render: (s) => date(s.since) },
            ...(canManage ? [{ key: 'x', header: '', render: (s) => <Button variant="ghost" size="sm" icon={X} aria-label={`Remove ${fullName(s)}`} onClick={(e) => { e.stopPropagation(); setRemoving(s); }} /> }] : []),
          ]}
        />
      </section>
      <BatchFormModal open={editing} batch={b} onClose={() => setEditing(false)} />
      <Modal open={adding} onClose={() => setAdding(false)} title={`Add students to ${b.name}`} size="lg"
        footer={<><span className="cell-sub" style={{ marginRight: 'auto' }}>{b.capacity - b.enrolled} place(s) left</span><Button variant="outline" onClick={() => setAdding(false)}>Cancel</Button><Button disabled={!selected.length} loading={add.isPending} onClick={() => add.mutate()}>Add {selected.length || ''}</Button></>}>
        <StudentPicker options={students.data} value={selected} onChange={setSelected} disabledIds={b.roster.map((r) => r._id)} />
      </Modal>
      <ConfirmDialog open={Boolean(removing)} onClose={() => setRemoving(null)} onConfirm={() => remove.mutate(removing._id)} loading={remove.isPending} title="Remove from batch?" message={`${fullName(removing)} will be removed from ${b.name}. Attendance history is kept.`} confirmLabel="Remove" />
      <ConfirmDialog open={deleting} onClose={() => setDeleting(false)} onConfirm={() => destroy.mutate()} loading={destroy.isPending} title="Delete batch?" message="Only batches with no active students can be deleted. Consider marking it completed instead." confirmLabel="Delete" />
    </>
  );
}
