import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import { get, post } from '../../services/api';
import { useApiMutation } from '../../hooks/useApi';
import { dateTime } from '../../utils/format';

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();
  const count = useQuery({ queryKey: ['/notifications/unread-count'], queryFn: async () => (await get('/notifications/unread-count')).data, refetchInterval: 60_000 });
  const list = useQuery({ queryKey: ['/notifications', { limit: 8 }], queryFn: () => get('/notifications', { limit: 8 }), enabled: open });
  const markRead = useApiMutation((id) => post(`/notifications/${id}/read`), { invalidate: ['/notifications'] });
  const markAll = useApiMutation(() => post('/notifications/read-all'), { invalidate: ['/notifications'], success: 'All notifications marked as read' });

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const unread = count.data?.unread || 0;
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button type="button" className="topbar__icon-btn" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Bell size={18} />
        {unread > 0 && <span className="topbar__dot tabular">{unread > 99 ? '99+' : unread}</span>}
      </button>
      {open && (
        <div className="notif-pop" role="dialog" aria-label="Notifications">
          <div className="notif-pop__head">
            <strong>Notifications</strong>
            {unread > 0 && <button type="button" className="btn btn--ghost btn--sm" onClick={() => markAll.mutate()}>Mark all read</button>}
          </div>
          <ul className="notif-list">
            {list.isLoading && <li className="empty-inline">Loading…</li>}
            {list.data?.data?.length === 0 && <li className="empty-inline">You're all caught up.</li>}
            {list.data?.data?.map((n) => (
              <li key={n._id} className={`notif ${n.readAt ? '' : 'notif--unread'}`}>
                <span className={`notif__dot ${n.readAt ? 'notif__dot--read' : ''}`} aria-hidden />
                <button
                  type="button"
                  onClick={() => {
                    if (!n.readAt) markRead.mutate(n._id);
                    setOpen(false);
                    if (n.link) navigate(n.link);
                  }}
                >
                  <strong>{n.title}</strong>
                  {n.message && <span>{n.message}</span>}
                  <small>{dateTime(n.createdAt)}</small>
                </button>
              </li>
            ))}
          </ul>
          <div className="notif-pop__head" style={{ borderTop: '1px solid var(--border)', borderBottom: 0 }}>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setOpen(false); navigate('/portal/notifications'); }}>View all</button>
          </div>
        </div>
      )}
    </div>
  );
}
