import { useState } from 'react';
import { Check, MessageSquare } from 'lucide-react';
import { usePublicHome } from '../../hooks/usePublicHome';
import { useSeo } from '../../hooks/useSeo';
import { PageHero, Reveal, SectionHead } from '../../components/public/Reveal';
import { CTASection } from '../../components/public/sections';
import { EnquiryModal } from '../../components/public/EnquiryModal';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback';
import { mediaUrl } from '../../services/api';

export default function ProgramsPage() {
  useSeo({ title: 'Coaching Programs', description: 'Batting Mastery, Bowling Accuracy, Fielding Focus and Fitness & Conditioning programs at 3S Sports Cricket Academy.', path: '/programs' });
  const { data, isLoading, isError, error, refetch } = usePublicHome();
  const [target, setTarget] = useState(null);
  const programs = data?.programs || [];
  const levels = data?.settings?.trainingLevels || [];
  return (
    <>
      <PageHero eyebrow="Coaching programs" title="Programs Built Around Every Skill" text="Batting, bowling, fielding and fitness coaching — each with clear objectives and skills to develop." image="/media/site/program-batting.webp" />
      <section className="section">
        <div className="container">
          {isLoading && <Skeleton height={360} radius={24} />}
          {isError && <ErrorState error={error} onRetry={refetch} />}
          {!isLoading && !isError && programs.length === 0 && <EmptyState title="Programs coming soon" message="Program details will be published here shortly." />}
          {programs.map((p, i) => (
            <article key={p._id} id={p.slug} className="program-detail">
              <Reveal className="program-detail__media">
                {p.image?.url && <img src={mediaUrl(p.image.url)} alt={`${p.title} training session`} loading={i === 0 ? 'eager' : 'lazy'} />}
              </Reveal>
              <Reveal delay={0.08}>
                <span className="eyebrow">Program {String(i + 1).padStart(2, '0')}</span>
                <h2>{p.title}</h2>
                <p className="lead" style={{ color: 'var(--text)' }}>{p.summary}</p>
                {p.description && <p className="muted">{p.description}</p>}
                <div className="program-detail__cols">
                  {p.objectives?.length > 0 && (
                    <div>
                      <p className="detail-label">Training objectives</p>
                      <ul className="checklist">
                        {p.objectives.map((o) => <li key={o}><Check size={16} aria-hidden />{o}</li>)}
                      </ul>
                    </div>
                  )}
                  {p.skills?.length > 0 && (
                    <div>
                      <p className="detail-label">Key skills developed</p>
                      <ul className="pill-list">{p.skills.map((s) => <li key={s}>{s}</li>)}</ul>
                      {p.level && (
                        <>
                          <p className="detail-label" style={{ marginTop: 'var(--space-4)' }}>Suitable for</p>
                          <p style={{ margin: 0 }}>{p.level}</p>
                        </>
                      )}
                    </div>
                  )}
                </div>
                <div className="row">
                  <Button icon={MessageSquare} onClick={() => setTarget({ type: 'program', id: p._id, title: p.title })}>Enquire about this program</Button>
                  <Button variant="outline" to={`/join?program=${p._id}`}>Register</Button>
                </div>
              </Reveal>
            </article>
          ))}
        </div>
      </section>
      {levels.length > 0 && (
        <section className="section section--blue">
          <div className="container">
            <SectionHead center eyebrow="Batches" title="Training Levels" text="Programs are delivered in batches matched to each player’s age and level." />
            <div className="levels">
              {levels.map((l) => (
                <div key={l.title} className="level-card">
                  <h3>{l.title}</h3>
                  <p>{l.description}</p>
                </div>
              ))}
            </div>
            <p className="text-center muted" style={{ marginTop: 'var(--space-5)', fontSize: 'var(--fs-sm)' }}>
              Contact the academy for current batch timings and fees.
            </p>
          </div>
        </section>
      )}
      <CTASection />
      {target && <EnquiryModal target={target} onClose={() => setTarget(null)} />}
    </>
  );
}
