import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Send, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { useApiMutation, useApiQuery } from '../../hooks/useApi';
import { useListParams } from '../../hooks/useListParams';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { downloadCSV, patch, post } from '../../services/api';
import { PageHeader, SearchInput, Toolbar } from '../../components/ui/misc';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Select, Textarea } from '../../components/ui/Field';
import { ErrorState, PageLoader, StatusBadge, Badge } from '../../components/ui/Feedback';
import { StudentFormModal } from '../students/StudentFormModal';
import { ENQUIRY_STATUSES, ENQUIRY_TYPES } from '../../utils/constants';
import { ageFrom, date, dateTime, telHref, titleCase } from '../../utils/format';

function EnquiryDetail({ id, onClose }) {
  const q = useApiQuery(`/enquiries/${id}`);
  const [note, setNote] = useState('');
  const [converting, setConverting] = useState(false);
  const e = q.data?.data;
  const update = useApiMutation((body) => patch(`/enquiries/${id}`, body), { invalidate: ['/enquiries', '/reports'], success: 'Enquiry updated' });
  const addNote = useApiMutation(() => post(`/enquiries/${id}/notes`, { text: note }), { invalidate: [`/enquiries`], success: 'Note added', onSuccess: () => setNote('') });
  const [first, ...rest] = (e?.studentName || e?.name || '').split(' ');
  return (
    <Modal open onClose={onClose} title="Enquiry" size="lg">
      {q.isLoading && <PageLoader />}
      {q.isError && <ErrorState error={q.error} onRetry={q.refetch} />}
      {e && (
        <div className="stack">
          <div className="row row--between">
            <div className="row"><Badge tone="navy">{titleCase(e.type)}</Badge><StatusBadge status={e.status} /></div>
            <span className="cell-sub">Received {dateTime(e.createdAt)}</span>
          </div>
          <dl className="kv">
            <dt>{e.type === 'registration' ? 'Student' : 'Name'}</dt><dd>{e.studentName || e.name}</dd>
            {e.dateOfBirth && <><dt>Date of birth</dt><dd>{date(e.dateOfBirth)} (age {ageFrom(e.dateOfBirth)})</dd></>}
            {e.guardianName && <><dt>Parent / guardian</dt><dd>{e.guardianName}</dd></>}
            <dt>Phone</dt><dd><a href={telHref(e.phone)} style={{ color: 'var(--orange-500)' }}>{e.phone}</a></dd>
            <dt>Email</dt><dd>{e.email ? <a href={`mailto:${e.email}`} style={{ color: 'var(--orange-500)' }}>{e.email}</a> : '—'}</dd>
            {e.program && <><dt>Program</dt><dd>{e.program.title}</dd></>}
            {e.event && <><dt>Event</dt><dd>{e.event.title}</dd></>}
            {e.preferredBatch && <><dt>Preferred batch</dt><dd>{e.preferredBatch}</dd></>}
            {e.experience && <><dt>Experience</dt><dd>{e.experience}</dd></>}
            {e.subject && <><dt>Subject</dt><dd>{e.subject}</dd></>}
            {e.message && <><dt>Message</dt><dd style={{ whiteSpace: 'pre-wrap' }}>{e.message}</dd></>}
          </dl>
          <div className="row">
            <Select label="Status" value={e.status} onChange={(ev) => update.mutate({ status: ev.target.value })} options={ENQUIRY_STATUSES.map((s) => ({ value: s, label: titleCase(s) }))} />
            {e.type === 'registration' && e.status !== 'converted' && <Button icon={UserPlus} style={{ alignSelf: 'end' }} onClick={() => setConverting(true)}>Convert to student</Button>}
          </div>
          <div>
            <p className="detail-label">Follow-up notes</p>
            {e.notes.length === 0 && <p className="muted" style={{ fontSize: 'var(--fs-sm)' }}>No notes yet.</p>}
            <ul className="list-plain">{e.notes.map((n) => <li key={n._id} className="activity-item" style={{ paddingInline: 0 }}><div>{n.text}<div className="cell-sub">{n.by?.name} · {dateTime(n.at)}</div></div></li>)}</ul>
            <Textarea label="Add a note" rows={2} value={note} onChange={(ev) => setNote(ev.target.value)} placeholder="e.g. Called parent, trial booked for Saturday" />
            <Button size="sm" icon={Send} disabled={!note.trim()} loading={addNote.isPending} onClick={() => addNote.mutate()} style={{ marginTop: 8 }}>Add note</Button>
          </div>
        </div>
      )}
      {e && (
        <StudentFormModal
          open={converting}
          onClose={() => setConverting(false)}
          prefill={{ firstName: first, lastName: rest.join(' '), dateOfBirth: e.dateOfBirth, guardianName: e.guardianName, phone: e.phone, email: e.email, program: e.program?._id, notes: e.message, enquiry: e._id }}
          onSaved={() => { setConverting(false); q.refetch(); }}
        />
      )}
    </Modal>
  );
}

export default function EnquiriesPage() {
  useDocumentTitle('Enquiries');
  const [params, set] = useListParams();
  const [sp, setSp] = useSearchParams();
  const open = sp.get('open');
  const q = useApiQuery('/enquiries', params, { keepPrevious: true });
  const setOpen = (id) => setSp((prev) => { const n = new URLSearchParams(prev); if (id) n.set('open', id); else n.delete('open'); return n; }, { replace: true });
  return (
    <>
      <PageHeader title="Enquiries" subtitle="Registration, contact, program and event enquiries from the website" breadcrumbs={[{ label: 'Portal', to: '/portal' }, { label: 'Enquiries' }]}
        actions={<Button variant="outline" icon={Download} onClick={() => downloadCSV('/enquiries', params, 'enquiries.csv').catch((e) => toast.error(e.message))}>Export CSV</Button>} />
      <div className="card">
        <Toolbar>
          <SearchInput value={params.q} onChange={(q2) => set({ q: q2 })} placeholder="Search name, phone, email…" />
          <select className="select" aria-label="Status" value={params.status || ''} onChange={(e) => set({ status: e.target.value })}><option value="">All statuses</option>{ENQUIRY_STATUSES.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}</select>
          <select className="select" aria-label="Type" value={params.type || ''} onChange={(e) => set({ type: e.target.value })}><option value="">All types</option>{ENQUIRY_TYPES.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}</select>
          <input className="input" type="date" aria-label="From" value={params.from || ''} onChange={(e) => set({ from: e.target.value })} />
          <input className="input" type="date" aria-label="To" value={params.to || ''} onChange={(e) => set({ to: e.target.value })} />
        </Toolbar>
        <DataTable
          query={q}
          rows={q.data?.data}
          meta={q.data?.meta}
          sort={params.sort}
          onSort={(sort) => set({ sort })}
          onPage={(page) => set({ page }, { resetPage: false })}
          onRowClick={(e) => setOpen(e._id)}
          empty={{ title: 'No enquiries', message: 'Website enquiries will appear here.' }}
          columns={[
            { key: 'createdAt', header: 'Received', sortKey: 'createdAt', render: (e) => dateTime(e.createdAt) },
            { key: 'type', header: 'Type', render: (e) => titleCase(e.type) },
            { key: 'name', header: 'Name', sortKey: 'name', render: (e) => <><div className="cell-title">{e.name}</div><div className="cell-sub">{e.phone}</div></> },
            { key: 'about', header: 'About', render: (e) => e.program?.title || e.event?.title || e.subject || '—' },
            { key: 'notes', header: 'Notes', align: 'right', render: (e) => e.notes?.length || 0 },
            { key: 'status', header: 'Status', sortKey: 'status', render: (e) => <StatusBadge status={e.status} /> },
          ]}
        />
      </div>
      {open && <EnquiryDetail id={open} onClose={() => setOpen(null)} />}
    </>
  );
}
