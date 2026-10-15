import {
  ArrowRight, BarChart3, Brain, CalendarDays, Eye, HeartPulse, Medal, Quote, Target, Trophy,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Skeleton } from '../ui/Feedback';
import { Reveal, SectionHead } from './Reveal';
import { TestimonialCard } from './Cards';
import { mediaUrl } from '../../services/api';
import { responsive } from '../../utils/media';

export function IntroSection({ settings, showLink = true }) {
  const about = settings?.about || {};
  return (
    <section className="section">
      <div className="container intro">
        <Reveal className="intro__collage">
          <img src="/media/site/about-training.webp" alt="Coach briefing players before a training session" loading="lazy" />
          <img src="/media/site/facility-nets.webp" alt="Batting practice in the nets" loading="lazy" />
          <img src="/media/site/about-team.webp" alt="Academy players group photo" loading="lazy" />
        </Reveal>
        <Reveal delay={0.1}>
          <span className="eyebrow">About the academy</span>
          <h2>Excellence, discipline &amp; team spirit</h2>
          {about.intro ? <p>{about.intro}</p> : <Skeleton height={90} />}
          <div className="vm-grid">
            {about.vision && (
              <div className="vm-card">
                <h3><Eye size={18} aria-hidden /> Vision</h3>
                <p>{about.vision}</p>
              </div>
            )}
            {about.mission && (
              <div className="vm-card">
                <h3><Target size={18} aria-hidden /> Mission</h3>
                <p>{about.mission}</p>
              </div>
            )}
          </div>
          {showLink && (
            <div style={{ marginTop: 'var(--space-5)' }}>
              <Button to="/about" variant="outline" iconRight={ArrowRight}>More about us</Button>
            </div>
          )}
        </Reveal>
      </div>
    </section>
  );
}

/** Renders only when verified statistics are present in the site settings. */
export function StatsSection({ stats }) {
  if (!stats?.length) return null;
  return (
    <section className="section section--navy" aria-label="Academy statistics" style={{ paddingBlock: 'var(--space-7)' }}>
      <div className="container stats">
        {stats.map((s) => (
          <Reveal key={s.label} className="stat">
            <strong>{s.value}</strong>
            <span>{s.label}</span>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function MentorSection({ mentor }) {
  if (!mentor?.message) return null;
  return (
    <section className="section section--navy" aria-labelledby="mentor-heading">
      <div className="container mentor">
        <Reveal className="mentor__photo">
          <img src={mediaUrl(mentor.photo?.url || '/media/coaches/sachin.webp')} alt={`${mentor.name}, ${mentor.designation}`} loading="lazy" />
        </Reveal>
        <Reveal delay={0.1}>
          <span className="eyebrow" id="mentor-heading">From the head coach</span>
          <Quote size={40} className="mentor__quote-icon" aria-hidden />
          <blockquote className="mentor__quote">{mentor.message}</blockquote>
          <p className="mentor__name">{mentor.name}</p>
          <p className="mentor__role">{mentor.designation}</p>
        </Reveal>
      </div>
    </section>
  );
}

const WHY = [
  { icon: Medal, title: 'Experienced coaching team', text: 'A head coach with 10+ years of experience, supported by coaches with 4+ years each.' },
  { icon: CalendarDays, title: 'Batches for every level', text: 'Beginner, intermediate and advanced batches so every player trains at the right level.' },
  { icon: BarChart3, title: 'Technology-driven tracking', text: 'Attendance, training and performance are recorded so progress is visible to players and parents.' },
  { icon: Trophy, title: 'Real match experience', text: 'Practice matches and the 3S Premier League give players regular game time.' },
  { icon: HeartPulse, title: 'Fitness built in', text: 'Conditioning, warm-ups and mobility are part of how players train.' },
  { icon: Brain, title: 'Character & mindset', text: 'Mindset sessions that build discipline, confidence and resilience alongside skill.' },
];

export function WhySection() {
  return (
    <section className="section section--lime">
      <div className="container">
        <SectionHead center eyebrow="Why 3S Sports" title="Why Choose 3S Sports Cricket Academy" text="More than coaching drills — a complete environment for developing cricketers." />
        <div className="why-grid">
          {WHY.map(({ icon: Icon, title, text }, i) => (
            <Reveal key={title} className="why-card" delay={i * 0.05}>
              <div className="why-card__icon"><Icon size={22} aria-hidden /></div>
              <h3>{title}</h3>
              <p>{text}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FacilitiesGrid({ facilities, loading, limit }) {
  const list = limit ? facilities.slice(0, limit) : facilities;
  return (
    <div className="facility-grid">
      {loading
        ? Array.from({ length: limit || 6 }).map((_, i) => <Skeleton key={i} height={240} radius={18} />)
        : list.map((f, i) => (
            <Reveal key={f._id} className="facility-card" delay={i * 0.05}>
              {f.image?.url && <img {...responsive(f.image.url, f.image.thumbUrl)} sizes="(max-width: 560px) 100vw, (max-width: 960px) 50vw, 33vw" alt="" loading="lazy" />}
              <div className="facility-card__body">
                <h3>{f.title}</h3>
                {f.description && <p>{f.description}</p>}
              </div>
            </Reveal>
          ))}
    </div>
  );
}

export function TestimonialsSection({ testimonials }) {
  if (!testimonials?.length) return null;
  return (
    <section className="section section--tint">
      <div className="container">
        <SectionHead center eyebrow="Testimonials" title="Players’ Voices" />
        <div className="testimonial-grid">
          {testimonials.map((t, i) => (
            <Reveal key={t._id} delay={i * 0.06}>
              <TestimonialCard t={t} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
