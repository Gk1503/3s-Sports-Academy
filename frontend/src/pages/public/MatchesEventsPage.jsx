import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, Trophy } from 'lucide-react';
import { get } from '../../services/api';
import { useSeo } from '../../hooks/useSeo';
import { PageHero, SectionHead } from '../../components/public/Reveal';
import { FixtureItem, EventCard } from '../../components/public/Cards';
import { EnquiryModal } from '../../components/public/EnquiryModal';
import { EmptyState, ErrorState, PageLoader, StatusBadge } from '../../components/ui/Feedback';
import { Tabs } from '../../components/ui/misc';
import { date } from '../../utils/format';

export default function MatchesEventsPage() {
  useSeo({ title: 'Matches & Events', description: 'Fixtures, results, tournaments and academy events from 3S Sports Cricket Academy.', path: '/matches-events' });
  const [tab, setTab] = useState('upcoming');
  const [target, setTarget] = useState(null);
  const q = useQuery({ queryKey: ['public-fixtures'], queryFn: async () => (await get('/public/fixtures')).data });
  const d = q.data || { upcoming: [], results: [], tournaments: [], events: [] };
  return (
    <>
      <PageHero eyebrow="Matches & events" title="Fixtures, Results & Academy Events" text="Follow our teams and upcoming academy events." image="/media/site/cta-team.webp" />
      <section className="section">
        <div className="container">
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { value: 'upcoming', label: `Upcoming matches (${d.upcoming.length})` },
              { value: 'results', label: `Results (${d.results.length})` },
              { value: 'tournaments', label: `Tournaments (${d.tournaments.length})` },
              { value: 'events', label: `Events (${d.events.length})` },
            ]}
          />
          {q.isLoading && <PageLoader />}
          {q.isError && <ErrorState error={q.error} onRetry={q.refetch} />}
          {!q.isLoading && !q.isError && (
            <>
              {tab === 'upcoming' && (d.upcoming.length ? <div className="fixture-list">{d.upcoming.map((m) => <FixtureItem key={m._id} m={m} />)}</div> : <EmptyState icon={CalendarDays} title="No upcoming matches published" message="Check back soon for new fixtures." />)}
              {tab === 'results' && (d.results.length ? <div className="fixture-list">{d.results.map((m) => <FixtureItem key={m._id} m={m} />)}</div> : <EmptyState icon={Trophy} title="No results published yet" />)}
              {tab === 'tournaments' &&
                (d.tournaments.length ? (
                  <div className="fixture-list">
                    {d.tournaments.map((t) => (
                      <article key={t._id} className="fixture" style={{ gridTemplateColumns: '1fr auto' }}>
                        <div>
                          <h3 className="fixture__title">{t.name}</h3>
                          <div className="fixture__meta">
                            <span>{date(t.startDate)}{t.endDate ? ` – ${date(t.endDate)}` : ''}</span>
                            {t.venue && <span>{t.venue}</span>}
                            {t.organizer && <span>Organised by {t.organizer}</span>}
                          </div>
                          {t.description && <p className="fixture__score muted">{t.description}</p>}
                          {t.result && <p className="fixture__score"><strong>{t.result}</strong></p>}
                        </div>
                        <StatusBadge status={t.status} />
                      </article>
                    ))}
                  </div>
                ) : <EmptyState icon={Trophy} title="No tournaments published yet" />)}
              {tab === 'events' && (d.events.length ? <div className="event-grid">{d.events.map((e) => <EventCard key={e._id} e={e} onEnquire={(ev) => setTarget({ type: 'event', id: ev._id, title: ev.title })} />)}</div> : <EmptyState icon={CalendarDays} title="No events published yet" />)}
            </>
          )}
        </div>
      </section>
      <section className="section section--blue">
        <div className="container">
          <SectionHead center title="Interested in an event or trial?" text="Send us an enquiry and the academy team will get back to you." />
          <div className="row" style={{ justifyContent: 'center' }}>
            <a className="btn btn--primary" href="/contact">Contact the academy</a>
          </div>
        </div>
      </section>
      {target && <EnquiryModal target={target} onClose={() => setTarget(null)} />}
    </>
  );
}
