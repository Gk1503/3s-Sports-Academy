import { useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { useApiQuery } from '../../hooks/useApi';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { downloadCSV, mediaUrl } from '../../services/api';
import { PageHeader, Tabs, Toolbar } from '../../components/ui/misc';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Feedback';
import { ContentManager } from '../../components/portal/ContentManager';
import { Stars } from '../../components/public/Cards';
import { SiteSettingsForm } from './SiteSettingsForm';
import { PERF_CATEGORIES } from '../../utils/constants';
import { dateTime, titleCase } from '../../utils/format';

const TABS = [
  { value: 'site', label: 'Website content' },
  { value: 'coaches', label: 'Coach profiles' },
  { value: 'facilities', label: 'Facilities' },
  { value: 'testimonials', label: 'Testimonials' },
  { value: 'metrics', label: 'Performance metrics' },
  { value: 'subscribers', label: 'Subscribers' },
  { value: 'audit', label: 'Audit log' },
];

function Subscribers() {
  const [page, setPage] = useState(1);
  const q = useApiQuery('/newsletter', { page }, { keepPrevious: true });
  return (
    <div className="card">
      <Toolbar><span className="cell-sub">{q.data?.meta?.total ?? 0} subscriber(s)</span><div className="toolbar__grow" /><Button variant="outline" icon={Download} onClick={() => downloadCSV('/newsletter', {}, 'subscribers.csv').catch((e) => toast.error(e.message))}>CSV</Button></Toolbar>
      <DataTable query={q} rows={q.data?.data} meta={q.data?.meta} onPage={setPage} empty={{ title: 'No subscribers yet' }}
        columns={[{ key: 'email', header: 'Email' }, { key: 'status', header: 'Status', render: (s) => titleCase(s.status) }, { key: 'createdAt', header: 'Subscribed', render: (s) => dateTime(s.createdAt) }]} />
    </div>
  );
}

function AuditLog() {
  const [page, setPage] = useState(1);
  const [entity, setEntity] = useState('');
  const q = useApiQuery('/admin/audit-logs', { page, entity, limit: 30 }, { keepPrevious: true });
  return (
    <div className="card">
      <Toolbar>
        <select className="select" aria-label="Entity" value={entity} onChange={(e) => { setEntity(e.target.value); setPage(1); }}>
          <option value="">All records</option>
          {['User', 'StudentProfile', 'Coach', 'Batch', 'Attendance', 'FeeAssignment', 'PaymentTransaction', 'Match', 'Enquiry', 'SiteSettings', 'GalleryItem'].map((x) => <option key={x} value={x}>{titleCase(x.replace(/([a-z])([A-Z])/g, '$1 $2'))}</option>)}
        </select>
      </Toolbar>
      <DataTable query={q} rows={q.data?.data} meta={q.data?.meta} onPage={setPage} empty={{ title: 'No audit entries' }}
        columns={[
          { key: 'createdAt', header: 'When', render: (a) => dateTime(a.createdAt) },
          { key: 'actor', header: 'User', render: (a) => a.actor?.name || 'System' },
          { key: 'action', header: 'Action', render: (a) => <Badge tone="navy">{titleCase(a.action)}</Badge> },
          { key: 'entity', header: 'Record', render: (a) => a.entity },
          { key: 'summary', header: 'Details', render: (a) => a.summary || (a.changes ? <code style={{ fontSize: 11 }}>{JSON.stringify(a.changes).slice(0, 120)}</code> : '—') },
        ]} />
    </div>
  );
}

export default function SettingsPage() {
  useDocumentTitle('Settings');
  const [sp, setSp] = useSearchParams();
  const tab = sp.get('tab') || 'site';
  return (
    <>
      <PageHeader title="Settings" subtitle="Website content, public profiles and system configuration" breadcrumbs={[{ label: 'Portal', to: '/portal' }, { label: 'Settings' }]} />
      <Tabs tabs={TABS} value={tab} onChange={(t) => setSp(t === 'site' ? {} : { tab: t }, { replace: true })} />
      {tab === 'site' && <SiteSettingsForm />}
      {tab === 'coaches' && (
        <ContentManager resource="/coach-profiles" title="Coach profiles" singular="Coach profile" reorderable defaultSort="order"
          emptyMessage="Public coach profiles appear on the Coaches page."
          fields={[
            { name: 'name', label: 'Name', required: true },
            { name: 'designation', label: 'Designation', hint: 'e.g. Head Coach & Mentor' },
            { name: 'specialization', label: 'Coaching specialization' },
            { name: 'experience', label: 'Experience', hint: 'Only verified, e.g. 10+ Years' },
            { name: 'bio', label: 'Biography', type: 'textarea' },
            { name: 'qualifications', label: 'Qualifications', type: 'list', hint: 'One per line — verified qualifications only' },
            { name: 'photo', label: 'Photo', type: 'image', folder: 'coaches' },
            { name: 'isHeadCoach', label: 'Feature as head coach', type: 'checkbox' },
            { name: 'isPublished', label: 'Show on website', type: 'checkbox', default: true },
          ]}
          columns={[
            { key: 'name', header: 'Coach', render: (c) => <div className="row" style={{ flexWrap: 'nowrap' }}>{c.photo?.url && <img src={mediaUrl(c.photo.url)} alt="" width="40" height="40" style={{ borderRadius: '50%', objectFit: 'cover' }} />}<div><div className="cell-title">{c.name}</div><div className="cell-sub">{c.designation}</div></div></div> },
            { key: 'experience', header: 'Experience', render: (c) => c.experience || '—' },
          ]} />
      )}
      {tab === 'facilities' && (
        <ContentManager resource="/facilities" title="Facilities" singular="Facility" reorderable defaultSort="order"
          fields={[{ name: 'title', label: 'Title', required: true, span: 2 }, { name: 'description', label: 'Description', type: 'textarea' }, { name: 'image', label: 'Photo', type: 'image', folder: 'facilities' }, { name: 'isPublished', label: 'Show on website', type: 'checkbox', default: true }]}
          columns={[{ key: 'title', header: 'Facility', render: (f) => <div className="row" style={{ flexWrap: 'nowrap' }}>{f.image?.url && <img src={mediaUrl(f.image.thumbUrl || f.image.url)} alt="" width="56" height="42" style={{ borderRadius: 6, objectFit: 'cover' }} />}<div><div className="cell-title">{f.title}</div><div className="cell-sub">{f.description}</div></div></div> }]} />
      )}
      {tab === 'testimonials' && (
        <ContentManager resource="/testimonials" title="Testimonials" singular="Testimonial" reorderable defaultSort="order"
          emptyMessage="Only add genuine feedback from players or parents, with their permission."
          fields={[{ name: 'name', label: 'Name', required: true }, { name: 'roleLabel', label: 'Label', hint: 'Optional, e.g. Parent, U-16 player' }, { name: 'rating', label: 'Rating', type: 'select', options: ['5', '4', '3', '2', '1'].map((v) => ({ value: v, label: `${v} stars` })), default: '5', toForm: (v) => String(v ?? 5), toApi: Number }, { name: 'text', label: 'Feedback', type: 'textarea', required: true }, { name: 'isPublished', label: 'Show on website', type: 'checkbox', default: true }, { name: 'consentConfirmed', label: 'Permission to publish confirmed with the player or parent (required before it appears publicly)', type: 'checkbox', span: 2 }]}
          columns={[{ key: 'name', header: 'Player', render: (t) => <span className="cell-title">{t.name}</span> }, { key: 'text', header: 'Feedback', render: (t) => `“${t.text}”` }, { key: 'rating', header: 'Rating', render: (t) => <Stars rating={t.rating} /> }, { key: 'consent', header: 'Permission', render: (t) => (t.consentConfirmed ? <Badge tone="success">Confirmed</Badge> : <Badge tone="warning">Not confirmed — hidden</Badge>) }]} />
      )}
      {tab === 'metrics' && (
        <ContentManager resource="/performance/metrics" title="Metrics" singular="Metric" publishable={false} searchable={false} canDelete={false}
          emptyMessage="Metrics define what coaches can record for each category."
          fields={[
            { name: 'key', label: 'Key', required: true, hint: 'Internal id, cannot change later (e.g. dotBalls)' },
            { name: 'label', label: 'Label', required: true },
            { name: 'category', label: 'Category', type: 'select', options: PERF_CATEGORIES, required: true },
            { name: 'type', label: 'Type', type: 'select', options: [{ value: 'number', label: 'Number' }, { value: 'rating', label: 'Rating' }], default: 'number' },
            { name: 'unit', label: 'Unit', hint: 'e.g. runs, s, %' },
            { name: 'min', label: 'Minimum', type: 'number' },
            { name: 'max', label: 'Maximum', type: 'number' },
            { name: 'higherIsBetter', label: 'Higher is better', type: 'checkbox', default: true },
            { name: 'isActive', label: 'Active', type: 'checkbox', default: true },
          ]}
          columns={[
            { key: 'label', header: 'Metric', render: (m) => <><div className="cell-title">{m.label}</div><div className="cell-sub">{m.key}</div></> },
            { key: 'category', header: 'Category', render: (m) => titleCase(m.category) },
            { key: 'unit', header: 'Unit', render: (m) => (m.type === 'rating' ? `Rating ${m.min ?? 1}–${m.max ?? 10}` : m.unit || '—') },
            { key: 'active', header: 'Status', render: (m) => (m.isActive ? <Badge tone="success">Active</Badge> : <Badge>Inactive</Badge>) },
          ]} />
      )}
      {tab === 'subscribers' && <Subscribers />}
      {tab === 'audit' && <AuditLog />}
    </>
  );
}
