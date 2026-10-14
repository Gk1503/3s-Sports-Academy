import { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { useApiQuery } from '../../hooks/useApi';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useAuth } from '../../context/AuthContext';
import { downloadCSV } from '../../services/api';
import { PageHeader, Tabs, Toolbar } from '../../components/ui/misc';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { ErrorState, PageLoader, StatusBadge } from '../../components/ui/Feedback';
import { BarsChart, TrendChart, StackedChart, monthLabel, dayLabel, compactRupees } from '../../components/portal/Charts';
import { useBatchOptions } from '../shared/options';
import { date, fullName, money, isoDay, addDays, titleCase } from '../../utils/format';

const REPORTS = [
  { value: 'enrollment', label: 'Enrollment', days: 365 },
  { value: 'attendance', label: 'Attendance', days: 30, batch: true },
  { value: 'fees', label: 'Fee collection & outstanding', days: 365, admin: true },
  { value: 'coach-activity', label: 'Coach activity', days: 30 },
  { value: 'batch-utilization', label: 'Batch utilization', noDates: true },
  { value: 'performance', label: 'Training performance', days: 180 },
  { value: 'match-participation', label: 'Match participation', days: 365 },
];

function Card({ title, children, actions }) {
  return <section className="card" style={{ marginBottom: 16 }}><header className="card__header"><h2 className="card__title">{title}</h2>{actions}</header><div className="card__body">{children}</div></section>;
}

function Body({ type, data }) {
  switch (type) {
    case 'enrollment':
      return (
        <>
          <Card title="New students per month"><BarsChart data={data.byMonth} x="month" y="count" name="New students" xFormat={monthLabel} /></Card>
          <div className="two-col">
            <Card title="Students by status"><DataTable rows={data.byStatus.map((r) => ({ ...r, _id: r.status }))} columns={[{ key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> }, { key: 'count', header: 'Students', align: 'right' }]} /></Card>
            <Card title="Active students by program"><BarsChart data={data.byProgram} x="program" y="count" name="Students" horizontal height={220} /></Card>
          </div>
        </>
      );
    case 'attendance':
      return (
        <>
          <Card title="Daily attendance rate"><TrendChart data={data.trend} x="date" y="rate" name="Attendance %" format={(v) => `${v}%`} xFormat={dayLabel} yDomain={[0, 100]} /></Card>
          <Card title="By batch (lowest first)"><DataTable rows={data.byBatch.map((r) => ({ ...r, _id: r.batchId }))} empty={{ title: 'No attendance in this period' }} columns={[
            { key: 'batch', header: 'Batch' }, { key: 'total', header: 'Records', align: 'right' }, { key: 'attended', header: 'Attended', align: 'right' }, { key: 'absent', header: 'Absent', align: 'right' }, { key: 'excused', header: 'Excused', align: 'right' },
            { key: 'rate', header: 'Rate', align: 'right', render: (r) => <strong>{r.rate}%</strong> },
          ]} /></Card>
        </>
      );
    case 'fees':
      return (
        <>
          <Card title="Net collection per month"><BarsChart data={data.collection} x="month" y="net" name="Net collected" xFormat={monthLabel} format={money} axisFormat={compactRupees} /></Card>
          <Card title={`Outstanding fees (${data.outstanding.length})`}><DataTable rows={data.outstanding} empty={{ title: 'No outstanding fees' }} columns={[
            { key: 'student', header: 'Student', render: (r) => <>{fullName(r.student)}<div className="cell-sub">{r.student?.studentCode} · {r.student?.guardian?.phone || ''}</div></> },
            { key: 'title', header: 'Fee' }, { key: 'dueDate', header: 'Due', render: (r) => date(r.dueDate) }, { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            { key: 'balance', header: 'Balance', align: 'right', render: (r) => money(r.balance) },
          ]} /></Card>
        </>
      );
    case 'coach-activity':
      return <Card title="Coach activity"><DataTable rows={data.map((r) => ({ ...r, _id: r.coachId }))} empty={{ title: 'No coaches' }} columns={[
        { key: 'name', header: 'Coach', render: (r) => <>{r.name}<div className="cell-sub">{titleCase(r.role)}{!r.isActive && ' · inactive'}</div></> },
        { key: 'activeBatches', header: 'Active batches', align: 'right' }, { key: 'attendanceDays', header: 'Days attendance marked', align: 'right' }, { key: 'attendanceRecords', header: 'Attendance records', align: 'right' },
        { key: 'sessions', header: 'Sessions', align: 'right' }, { key: 'sessionsCompleted', header: 'Completed', align: 'right' }, { key: 'performanceRecords', header: 'Performance records', align: 'right' },
      ]} /></Card>;
    case 'batch-utilization':
      return (
        <>
          <Card title="Utilization by batch"><BarsChart data={data} x="name" y="utilization" name="Utilization %" horizontal height={Math.max(200, data.length * 40)} format={(v) => `${v}%`} /></Card>
          <Card title="Detail"><DataTable rows={data.map((r) => ({ ...r, _id: r.batchId }))} columns={[
            { key: 'name', header: 'Batch' }, { key: 'program', header: 'Program', render: (r) => r.program || '—' }, { key: 'coach', header: 'Coach', render: (r) => r.coach || '—' },
            { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> }, { key: 'enrolled', header: 'Enrolled', align: 'right', render: (r) => `${r.enrolled} / ${r.capacity}` },
            { key: 'utilization', header: 'Utilization', align: 'right', render: (r) => `${r.utilization}%` },
          ]} /></Card>
        </>
      );
    case 'performance':
      return (
        <>
          <Card title="Records per month by category"><StackedChart data={data.byMonth} x="month" xFormat={monthLabel} series={['batting', 'bowling', 'fielding', 'fitness'].map((k) => ({ key: k, label: titleCase(k) }))} /></Card>
          <div className="two-col">
            <Card title="By category"><DataTable rows={data.byCategory.map((r) => ({ ...r, _id: r.category }))} empty={{ title: 'No records' }} columns={[{ key: 'category', header: 'Category', render: (r) => titleCase(r.category) }, { key: 'count', header: 'Records', align: 'right' }, { key: 'students', header: 'Players', align: 'right' }]} /></Card>
            <Card title="Most tracked players"><DataTable rows={data.students.map((r) => ({ ...r, _id: r.student?._id }))} empty={{ title: 'No records' }} columns={[{ key: 's', header: 'Student', render: (r) => fullName(r.student) }, { key: 'records', header: 'Records', align: 'right' }, { key: 'last', header: 'Last', render: (r) => date(r.last) }]} /></Card>
          </div>
        </>
      );
    case 'match-participation':
      return <Card title="Players by matches played"><DataTable rows={data.map((r) => ({ ...r, _id: r.student?._id }))} empty={{ title: 'No match participation in this period' }} columns={[
        { key: 's', header: 'Student', render: (r) => <>{fullName(r.student)}<div className="cell-sub">{r.student?.studentCode}</div></> },
        { key: 'matches', header: 'Matches', align: 'right' }, { key: 'won', header: 'Won', align: 'right' }, { key: 'captained', header: 'Captained', align: 'right' }, { key: 'last', header: 'Last match', render: (r) => date(r.last) },
      ]} /></Card>;
    default:
      return null;
  }
}

export default function ReportsPage() {
  useDocumentTitle('Reports');
  const { user } = useAuth();
  const available = REPORTS.filter((r) => !r.admin || user.role === 'admin');
  const [type, setType] = useState(available[0].value);
  const meta = REPORTS.find((r) => r.value === type);
  const [range, setRange] = useState({});
  const [batch, setBatch] = useState('');
  const batches = useBatchOptions(Boolean(meta.batch));
  const from = range[type]?.from ?? isoDay(addDays(new Date(), -(meta.days || 30)));
  const to = range[type]?.to ?? isoDay();
  const params = meta.noDates ? {} : { from, to, ...(meta.batch && batch ? { batch } : {}) };
  const q = useApiQuery(`/reports/${type}`, params, { keepPrevious: true });
  const setDates = (patch) => setRange((r) => ({ ...r, [type]: { from, to, ...patch } }));
  return (
    <>
      <PageHeader title="Reports" subtitle={user.role === 'admin' ? 'Academy-wide analytics from live records' : 'Analytics for batches and coaches you oversee'} breadcrumbs={[{ label: 'Portal', to: '/portal' }, { label: 'Reports' }]}
        actions={<><Button variant="outline" icon={Printer} onClick={() => window.print()}>Print</Button><Button variant="outline" icon={Download} onClick={() => downloadCSV(`/reports/${type}`, params, `${type}-report.csv`).catch((e) => toast.error(e.message))}>CSV</Button></>} />
      <Tabs value={type} onChange={setType} tabs={available} label="Report type" />
      {!meta.noDates && (
        <div className="card no-print" style={{ marginBottom: 16 }}>
          <Toolbar>
            <label className="row" style={{ gap: 6, fontSize: 'var(--fs-sm)' }}>From <input className="input" type="date" value={from} max={to} onChange={(e) => setDates({ from: e.target.value })} /></label>
            <label className="row" style={{ gap: 6, fontSize: 'var(--fs-sm)' }}>To <input className="input" type="date" value={to} min={from} onChange={(e) => setDates({ to: e.target.value })} /></label>
            {meta.batch && <select className="select" aria-label="Batch" value={batch} onChange={(e) => setBatch(e.target.value)}><option value="">All batches</option>{batches.data?.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}</select>}
          </Toolbar>
        </div>
      )}
      <p className="print-only"><strong>{meta.label}</strong> {meta.noDates ? '' : `· ${date(from)} – ${date(to)}`}</p>
      {q.isLoading && <PageLoader />}
      {q.isError && <ErrorState error={q.error} onRetry={q.refetch} />}
      {q.data && <Body type={type} data={q.data.data} />}
    </>
  );
}
