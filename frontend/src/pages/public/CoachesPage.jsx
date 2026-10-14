import { MessageSquare } from 'lucide-react';
import { usePublicHome } from '../../hooks/usePublicHome';
import { useSeo } from '../../hooks/useSeo';
import { PageHero, Reveal, SectionHead } from '../../components/public/Reveal';
import { CoachCard } from '../../components/public/Cards';
import { CTASection } from '../../components/public/sections';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback';
import { mediaUrl } from '../../services/api';

export default function CoachesPage() {
  useSeo({ title: 'Our Coaches', description: 'Meet the 3S Sports Cricket Academy coaching team, led by Head Coach & Mentor Sachin Suryavanshi.', path: '/coaches' });
  const { data, isLoading, isError, error, refetch } = usePublicHome();
  const coaches = data?.coaches || [];
  const mentor = data?.settings?.mentor;
  const head = coaches.find((c) => c.isHeadCoach);
  const others = coaches.filter((c) => c !== head);
  return (
    <>
      <PageHero eyebrow="Coaching team" title="Meet Our Expert Coaches" text="Our professional coaches guide you to excellence on and off the field." image="/media/site/mentor-session.webp" />
      <section className="section">
        <div className="container">
          {isLoading && <Skeleton height={380} radius={18} />}
          {isError && <ErrorState error={error} onRetry={refetch} />}
          {!isLoading && !isError && coaches.length === 0 && <EmptyState title="Coach profiles coming soon" />}
          {head && (
              <Reveal className="coach-card coach-card--featured" style={{ display: 'grid' }}>
                <div className="coach-card__photo">
                  {head.photo?.url && <img src={mediaUrl(head.photo.url)} alt={`${head.name}, ${head.designation}`} />}
                  {head.experience && <span className="coach-card__exp">{head.experience} experience</span>}
                </div>
                <div className="coach-card__body">
                  <span className="eyebrow">Head coach</span>
                  <h2 style={{ margin: 0 }}>{head.name}</h2>
                  <p className="coach-card__role">{head.designation}</p>
                  {head.specialization && <p className="coach-card__spec">{head.specialization}</p>}
                  {head.bio && <p>{head.bio}</p>}
                  {mentor?.message && <blockquote>“{mentor.message}”</blockquote>}
                  {head.qualifications?.length > 0 && (
                    <ul className="pill-list" style={{ marginTop: 12 }}>{head.qualifications.map((q) => <li key={q}>{q}</li>)}</ul>
                  )}
                </div>
              </Reveal>
          )}
          <div className="coaches-grid" style={{ marginTop: head ? 'var(--space-5)' : 0 }}>
            {others.map((c, i) => (
              <Reveal key={c._id} delay={i * 0.05}>
                <CoachCard coach={c} />
                {c.bio && <p className="muted" style={{ fontSize: 'var(--fs-sm)', marginTop: 8 }}>{c.bio}</p>}
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      <section className="section section--blue">
        <div className="container text-center">
          <SectionHead center eyebrow="Train with us" title="Want to train with our coaches?" text="Tell us about the player and we'll suggest the right batch and coach." />
          <div className="row" style={{ justifyContent: 'center' }}>
            <Button to="/join">Register interest</Button>
            <Button to="/contact" variant="outline" icon={MessageSquare}>Ask a question</Button>
          </div>
        </div>
      </section>
      <CTASection />
    </>
  );
}
