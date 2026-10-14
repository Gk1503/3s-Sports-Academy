import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useApiQuery } from '../../hooks/useApi';
import { useListParams } from '../../hooks/useListParams';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { PageHeader, Toolbar } from '../../components/ui/misc';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Feedback';
import { useBatchOptions, useStudentOptions, useMetrics } from '../shared/options';
import { PerformanceRecordModal } from './PerformanceRecordModal';
import { PERF_CATEGORIES } from '../../utils/constants';
import { date, fullName, titleCase } from '../../utils/format';

export default function PerformancePage() {
  useDocumentTitle('Performance Tracking');
  const navigate = useNavigate();
  const [params, set] = useListParams();
  const [recording, setRecording] = useState(false);
  const q = useApiQuery('/performance', params, { keepPrevious: true });
  const students = useStudentOptions();
  const batches = useBatchOptions();
  const metrics = useMetrics();
  const label = (k) => metrics.data?.find((m) => m.key === k)?.label || k;
  return (
    <>
      <PageHeader title="Performance Tracking" subtitle="Batting, bowling, fielding and fitness records for players in your scope" breadcrumbs={[{ label: 'Portal', to: '/portal' }, { label: 'Performance' }]} actions={<Button icon={Plus} onClick={() => setRecording(true)}>Record performance</Button>} />
      <div className="card">
        <Toolbar>
          <select className="select" aria-label="Student" value={params.student || ''} onChange={(e) => set({ student: e.target.value })}>
            <option value="">All students</option>
            {students.data?.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <select className="select" aria-label="Category" value={params.category || ''} onChange={(e) => set({ category: e.target.value })}>
            <option value="">All categories</option>
            {PERF_CATEGORIES.map((c) => <option key={c} value={c}>{titleCase(c)}</option>)}
          </select>
          <select className="select" aria-label="Batch" value={params.batch || ''} onChange={(e) => set({ batch: e.target.value })}>
            <option value="">All batches</option>
            {batches.data?.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
          </select>
          <input className="input" type="date" aria-label="From date" value={params.from || ''} onChange={(e) => set({ from: e.target.value })} />
          <input className="input" type="date" aria-label="To date" value={params.to || ''} onChange={(e) => set({ to: e.target.value })} />
        </Toolbar>
        <DataTable
          query={q}
          rows={q.data?.data}
          meta={q.data?.meta}
          onPage={(page) => set({ page }, { resetPage: false })}
          onRowClick={(r) => navigate(`/portal/students/${r.student._id}?tab=performance`)}
          empty={{ title: 'No performance records', message: 'Records appear here once coaches add them.' }}
          columns={[
            { key: 'date', header: 'Date', render: (r) => date(r.date) },
            { key: 'student', header: 'Student', render: (r) => <><div className="cell-title">{fullName(r.student)}</div><div className="cell-sub">{r.student?.studentCode}</div></> },
            { key: 'category', header: 'Category', render: (r) => titleCase(r.category) },
            { key: 'metrics', header: 'Metrics', render: (r) => <div className="chips-inline">{r.metrics.map((m) => <Badge key={m.key} tone="navy">{label(m.key)}: {m.value}</Badge>)}</div> },
            { key: 'by', header: 'Recorded by', render: (r) => r.recordedBy?.name },
          ]}
        />
      </div>
      <PerformanceRecordModal open={recording} onClose={() => setRecording(false)} studentId={params.student} />
    </>
  );
}
