import { useState } from 'react';
import { useApiQuery } from '../../hooks/useApi';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/Feedback';
import { date, titleCase } from '../../utils/format';

export function StudentTraining({ studentId }) {
  const [page, setPage] = useState(1);
  const q = useApiQuery('/training', { student: studentId, page, limit: 15 }, { keepPrevious: true });
  return (
    <div className="card">
      <DataTable
        query={q}
        rows={q.data?.data}
        meta={q.data?.meta}
        onPage={setPage}
        empty={{ title: 'No training sessions recorded for this player’s batches' }}
        columns={[
          { key: 'date', header: 'Date', render: (s) => <>{date(s.date)}<div className="cell-sub">{s.startTime ? `${s.startTime}–${s.endTime || ''}` : ''}</div></> },
          { key: 'title', header: 'Session', render: (s) => <><div className="cell-title">{s.title}</div><div className="cell-sub">{(s.focus || []).map(titleCase).join(', ')}</div></> },
          { key: 'batch', header: 'Batch', render: (s) => s.batch?.name },
          { key: 'objectives', header: 'Objectives', render: (s) => (s.objectives?.length ? s.objectives.join('; ') : '—') },
          { key: 'status', header: 'Status', render: (s) => <StatusBadge status={s.status} /> },
        ]}
      />
    </div>
  );
}
