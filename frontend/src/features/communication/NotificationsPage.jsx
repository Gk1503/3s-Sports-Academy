import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { useApiMutation, useApiQuery } from '../../hooks/useApi';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { post } from '../../services/api';
import { PageHeader, Tabs } from '../../components/ui/misc';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, PageLoader, Badge } from '../../components/ui/Feedback';
import { Pagination } from '../../components/ui/Pagination';
import { dateTime, titleCase } from '../../utils/format';

export default function NotificationsPage() {
  useDocumentTitle('Notifications');
  const navigate = useNavigate();
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const q = useApiQuery('/notifications', { page, unread: filter === 'unread' ? 'true' : undefined }, { keepPrevious: true });
  const read = useApiMutation((id) => post(`/notifications/${id}/read`), { invalidate: ['/notifications'] });
  const readAll = useApiMutation(() => post('/notifications/read-all'), { invalidate: ['/notifications'], success: 'All marked as read' });
  return (
    <>
      <PageHeader title="Notifications" breadcrumbs={[{ label: 'Portal', to: '/portal' }, { label: 'Notifications' }]} actions={<Button variant="outline" icon={CheckCheck} onClick={() => readAll.mutate()} disabled={!q.data?.meta?.unread}>Mark all read</Button>} />
      <Tabs value={filter} onChange={(v) => { setFilter(v); setPage(1); }} tabs={[{ value: 'all', label: 'All' }, { value: 'unread', label: `Unread${q.data?.meta?.unread ? ` (${q.data.meta.unread})` : ''}` }]} />
      <div className="card">
        {q.isLoading && <PageLoader />}
        {q.isError && <ErrorState error={q.error} onRetry={q.refetch} />}
        {q.data?.data?.length === 0 && <EmptyState icon={Bell} title={filter === 'unread' ? "You're all caught up" : 'No notifications yet'} />}
        <ul className="notif-list" style={{ maxHeight: 'none' }}>
          {q.data?.data?.map((n) => (
            <li key={n._id} className={`notif ${n.readAt ? '' : 'notif--unread'}`}>
              <span className={`notif__dot ${n.readAt ? 'notif__dot--read' : ''}`} aria-hidden />
              <button type="button" onClick={() => { if (!n.readAt) read.mutate(n._id); if (n.link) navigate(n.link); }}>
                <strong>{n.title}</strong>
                {n.message && <span>{n.message}</span>}
                <small><Badge>{titleCase(n.type)}</Badge> {dateTime(n.createdAt)}{!n.readAt && <span className="visually-hidden"> (unread)</span>}</small>
              </button>
            </li>
          ))}
        </ul>
        <Pagination meta={q.data?.meta} onPage={setPage} />
      </div>
    </>
  );
}
