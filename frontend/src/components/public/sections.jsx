import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, BarChart3, Brain, CalendarDays, Dumbbell, Eye, HeartPulse, Mail, MapPin, Medal, Phone, Quote, Shield, Target, Trophy, Users,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { EmptyState, Skeleton } from '../ui/Feedback';
import { Reveal, SectionHead } from './Reveal';
import { ProgramCard, CoachCard, TestimonialCard, FixtureItem, EventCard } from './Cards';
import { Lightbox } from './Lightbox';
import { SocialLinks } from './SocialLinks';
import { mediaUrl } from '../../services/api';
import { telHref } from '../../utils/format';
import { responsive } from '../../utils/media';

const HERO_FALLBACK = 'Building Better Cricketers For A Brighter Tomorrow';

/** Highlight the last two words of the headline in brand orange. */
function splitHeadline(title) {
  const words = title.split(' ');
  if (words.length < 4) return [title, ''];
  return [words.slice(0, -2).join(' '), words.slice(-2).join(' ')];
}

export function HeroSection({ settings, loading }) {
  const title = settings?.hero?.title || HERO_FALLBACK;
  const [a, b] = splitHeadline(title);
  const image = settings?.hero?.image?.url || '/media/site/hero-players.webp';
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="container hero__grid">
          <Reveal>
            <span className="eyebrow">3S Sports Cricket Academy</span>
            <h1 className="hero__title" id="hero-title">
              {a} <em>{b}</em>
            </h1>
            {loading ? (
              <Skeleton height={60} style={{ maxWidth: 520, marginBottom: 32, background: 'rgba(255,255,255,0.08)' }} />
            ) : (
              <p className="hero__text">{settings?.hero?.subtitle}</p>
            )}
            <div className="hero__actions">
              <Button to="/programs" size="lg" iconRight={ArrowRight}>Explore Programs</Button>
              <Button to="/join" size="lg" variant="light">Join the Academy</Button>
            </div>
          </Reveal>
          <Reveal className="hero__media" delay={0.15}>
            <div className="hero__accent" aria-hidden />
            <div className="hero__frame">
              <img src={mediaUrl(image)} alt="3S Sports Cricket Academy players in academy jerseys" fetchpriority="high" width="900" height="1125" />
            </div>
            {settings?.mentor?.name && (
              <div className="hero__badge">
                <img src={mediaUrl(settings.mentor.photo?.url || '/media/coaches/sachin.webp')} alt="" />
                <div>
                  <strong>{settings.mentor.name}</strong>
                  <span>{settings.mentor.designation}</span>
                </div>
              </div>
            )}
          </Reveal>
        </div>
      </section>
      <div className="container hero-strip">
        <Reveal className="hero-strip__inner">
          {[
            { icon: Target, title: 'Structured programs', text: 'Batting, bowling, fielding and fitness coaching' },
            { icon: Users, title: 'Experienced coaches', text: 'Led by a head coach with 10+ years of experience' },
            { icon: BarChart3, title: 'Digital tracking', text: 'Attendance and performance recorded every session' },
            { icon: Trophy, title: 'Match exposure', text: 'Practice matches and the 3S Premier League' },
          ].map(({ icon: Icon, title: t, text }) => (
            <div key={t} className="hero-strip__item">
              <span className="hero-strip__icon"><Icon size={22} aria-hidden /></span>
              <div>
                <h3>{t}</h3>
                <p>{text}</p>
              </div>
            </div>
          ))}
        </Reveal>
      </div>
    </>
  );
}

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

/** Renders only when administrators have entered verified statistics. */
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

export function ProgramsSection({ programs, loading }) {
  return (
    <section className="section section--blue" id="programs">
      <div className="container">
        <SectionHead eyebrow="Coaching programs" title="Our Elite Programs" text="Focused coaching across every core discipline of the game, delivered in age- and level-appropriate batches.">
          <Button to="/programs" variant="outline" iconRight={ArrowRight}>View all programs</Button>
        </SectionHead>
        <div className="programs-grid">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} height={340} radius={18} />)
            : programs.map((p, i) => (
                <Reveal key={p._id} delay={i * 0.06}>
                  <ProgramCard program={p} index={i} />
                </Reveal>
              ))}
        </div>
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

export function CoachesSection({ coaches, loading }) {
  return (
    <section className="section">
      <div className="container">
        <SectionHead eyebrow="Our team" title="Meet Our Coaches" text="Our professional coaches guide you to excellence on and off the field.">
          <Button to="/coaches" variant="outline" iconRight={ArrowRight}>All coaches</Button>
        </SectionHead>
        <div className="coaches-grid">
          {loading
            ? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} height={330} radius={18} />)
            : coaches.map((c, i) => (
                <Reveal key={c._id} delay={i * 0.05}>
                  <CoachCard coach={c} />
                </Reveal>
              ))}
        </div>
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
    <section className="section section--peach">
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

export function FacilitiesSection({ facilities, loading }) {
  if (!loading && !facilities.length) return null;
  return (
    <section className="section">
      <div className="container">
        <SectionHead eyebrow="Facilities" title="Where Players Train" text="Ground, nets and practice areas for skill work, match practice and conditioning.">
          <Button to="/facilities" variant="outline" iconRight={ArrowRight}>Explore facilities</Button>
        </SectionHead>
        <FacilitiesGrid facilities={facilities} loading={loading} limit={3} />
      </div>
    </section>
  );
}

export function TestimonialsSection({ testimonials }) {
  if (!testimonials?.length) return null;
  return (
    <section className="section section--blue">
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

export function HighlightsSection({ gallery }) {
  const [index, setIndex] = useState(null);
  if (!gallery?.length) return null;
  const items = gallery.slice(0, 5);
  return (
    <section className="section">
      <div className="container">
        <SectionHead eyebrow="Gallery" title="Academy Highlights" text="Training sessions, team moments, trophies and events from 3S Sports.">
          <Button to="/gallery" variant="outline" iconRight={ArrowRight}>Open gallery</Button>
        </SectionHead>
        <Reveal className="highlights">
          {items.map((g, i) => (
            <button key={g._id} type="button" onClick={() => setIndex(i)} aria-label={`View photo: ${g.caption || 'academy photo'}`}>
              <img src={mediaUrl(i === 0 ? g.media.url : g.media.thumbUrl || g.media.url)} alt="" loading="lazy" />
            </button>
          ))}
        </Reveal>
      </div>
      {index !== null && <Lightbox items={items} index={index} onIndex={setIndex} onClose={() => setIndex(null)} />}
    </section>
  );
}

export function FixturesSection({ matches = [], events = [], social }) {
  return (
    <section className="section section--blue">
      <div className="container">
        <SectionHead eyebrow="Matches & events" title="On the Calendar" text="Upcoming fixtures, recent results and academy events.">
          <Button to="/matches-events" variant="outline" iconRight={ArrowRight}>All matches &amp; events</Button>
        </SectionHead>
        {matches.length === 0 && events.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={CalendarDays}
              title="No fixtures published right now"
              message="New matches, camps and events will appear here as soon as they are announced."
              action={<SocialLinks social={social} />}
            />
          </div>
        ) : (
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))', alignItems: 'start' }}>
            {matches.length > 0 && (
              <div className="fixture-list">
                {matches.slice(0, 4).map((m) => <FixtureItem key={m._id} m={m} />)}
              </div>
            )}
            {events.length > 0 && (
              <div className="event-grid" style={{ gridTemplateColumns: '1fr' }}>
                {events.slice(0, 2).map((e) => <EventCard key={e._id} e={e} />)}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export function CTASection() {
  return (
    <section className="section">
      <div className="container">
        <Reveal className="cta">
          <div className="cta__body">
            <span className="eyebrow">Admissions</span>
            <h2>Join 3S SPORTS Cricket Academy Today!</h2>
            <p>Train with the best and take your cricket career to the next level. Tell us about the player and we’ll recommend the right batch.</p>
            <div className="hero__actions">
              <Button to="/join" size="lg" iconRight={ArrowRight}>Register interest</Button>
              <Button to="/contact" size="lg" variant="light">Talk to us</Button>
            </div>
          </div>
          <div className="cta__media">
            <img src="/media/site/cta-team.webp" alt="" loading="lazy" />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function ContactCards({ contact, social }) {
  if (!contact) return null;
  return (
    <div className="contact-cards">
      {contact.phone && (
        <a className="contact-card" href={telHref(contact.phone)}>
          <span className="contact-card__icon"><Phone size={20} aria-hidden /></span>
          <span><small>Call us</small><strong>{contact.phone}</strong></span>
        </a>
      )}
      {contact.email && (
        <a className="contact-card" href={`mailto:${contact.email}`}>
          <span className="contact-card__icon"><Mail size={20} aria-hidden /></span>
          <span><small>Email</small><strong>{contact.email}</strong></span>
        </a>
      )}
      {(contact.address || contact.mapLabel) && (
        <div className="contact-card">
          <span className="contact-card__icon"><MapPin size={20} aria-hidden /></span>
          <span><small>Location</small><strong>{contact.address || contact.mapLabel}</strong></span>
        </div>
      )}
      {social && (
        <div className="contact-card">
          <span className="contact-card__icon"><Shield size={20} aria-hidden /></span>
          <span><small>Follow the academy</small><SocialLinks social={social} /></span>
        </div>
      )}
    </div>
  );
}

export function ContactSection({ settings }) {
  return (
    <section className="section section--peach">
      <div className="container contact-grid" style={{ alignItems: 'center' }}>
        <Reveal>
          <span className="eyebrow">Contact</span>
          <h2>Get in touch with 3S Sports</h2>
          <p className="lead">We’d love to hear from you! Reach out for training, collaborations, or queries.</p>
          <div className="row">
            <Button to="/contact" iconRight={ArrowRight}>Send us a message</Button>
            <Button to="/join" variant="outline" icon={Dumbbell}>Register interest</Button>
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <ContactCards contact={settings?.contact} />
        </Reveal>
      </div>
    </section>
  );
}

export function AnnouncementStrip({ announcements }) {
  const a = announcements?.[0];
  if (!a) return null;
  return (
    <div className="announcement-strip" role="region" aria-label="Announcement">
      <div className="container">
        <strong>{a.title}</strong>
        <span className="nowrap" aria-hidden>·</span>
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.body}</span>
        <Link to="/matches-events" style={{ marginLeft: 'auto', textDecoration: 'underline', whiteSpace: 'nowrap' }}>Details</Link>
      </div>
    </div>
  );
}
