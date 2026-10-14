import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { PageHeader } from '../../components/ui/misc';
import { ContentManager } from '../../components/portal/ContentManager';
import { EVENT_TYPES } from '../../utils/constants';
import { date, titleCase } from '../../utils/format';

export default function EventsAdminPage() {
  useDocumentTitle('Events');
  return (
    <>
      <PageHeader title="Academy Events" subtitle="Camps, trials, workshops and ceremonies" breadcrumbs={[{ label: 'Portal', to: '/portal' }, { label: 'Events' }]} />
      <ContentManager
        resource="/events"
        title="Events"
        singular="Event"
        defaultSort="-startDate"
        filters={(p, set) => (
          <select className="select" aria-label="When" value={p.when || ''} onChange={(e) => set({ when: e.target.value || undefined })}>
            <option value="">All dates</option><option value="upcoming">Upcoming</option><option value="past">Past</option>
          </select>
        )}
        fields={[
          { name: 'title', label: 'Title', required: true, span: 2 },
          { name: 'type', label: 'Type', type: 'select', options: EVENT_TYPES, default: 'other' },
          { name: 'venue', label: 'Venue' },
          { name: 'startDate', label: 'Start', type: 'datetime', required: true },
          { name: 'endDate', label: 'End', type: 'datetime', toApi: (v) => (v ? new Date(v).toISOString() : null) },
          { name: 'description', label: 'Description', type: 'textarea' },
          { name: 'image', label: 'Image', type: 'image', folder: 'events' },
          { name: 'registrationOpen', label: 'Accept registrations / enquiries', type: 'checkbox' },
          { name: 'isPublished', label: 'Show on website', type: 'checkbox' },
        ]}
        columns={[
          { key: 'title', header: 'Event', render: (e) => <><div className="cell-title">{e.title}</div><div className="cell-sub">{titleCase(e.type)}</div></> },
          { key: 'startDate', header: 'Date', render: (e) => `${date(e.startDate)}${e.endDate ? ` – ${date(e.endDate)}` : ''}` },
          { key: 'venue', header: 'Venue', render: (e) => e.venue || '—' },
          { key: 'reg', header: 'Registration', render: (e) => (e.registrationOpen ? 'Open' : 'Closed') },
        ]}
      />
    </>
  );
}
