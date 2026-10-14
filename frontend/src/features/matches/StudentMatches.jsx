import { useState } from 'react';
import { useApiQuery } from '../../hooks/useApi';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/Feedback';
import { date } from '../../utils/format';

export function StudentMatches({ studentId }) {
  const [page, setPage] = useState(1);
  const q = useApiQuery('/matches', { ...(studentId && { student: studentId }), page, limit: 15 }, { keepPrevious: true });
  return (
    <div className="card">
      <DataTable
        query={q}
        rows={q.data?.data}
        meta={q.data?.meta}
        onPage={setPage}
        empty={{ title: 'No match participation yet' }}
        columns={[
          { key: 'date', header: 'Date', render: (m) => date(m.date) },
          { key: 'title', header: 'Match', render: (m) => <><div className="cell-title">{m.title}</div><div className="cell-sub">{m.teamName || '3S Sports'} vs {m.opponent || 'TBC'}{m.tournament?.name ? ` · ${m.tournament.name}` : ''}</div></> },
          { key: 'venue', header: 'Venue', render: (m) => m.venue || '—' },
          { key: 'score', header: 'Score', render: (m) => (m.result?.ourScore ? `${m.result.ourScore}${m.result.opponentScore ? ` vs ${m.result.opponentScore}` : ''}` : '—') },
          { key: 'status', header: 'Result', render: (m) => <StatusBadge status={m.result?.outcome || m.status} /> },
        ]}
      />
    </div>
  );
}
