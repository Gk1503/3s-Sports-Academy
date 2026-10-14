import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, MapPin, Quote, Star, Trophy } from 'lucide-react';
import { mediaUrl } from '../../services/api';
import { date, initials } from '../../utils/format';
import { responsive } from '../../utils/media';
import { StatusBadge } from '../ui/Feedback';

export function ProgramCard({ program, index }) {
  return (
    <article className="program-card">
      <div className="program-card__media">
        {program.image?.url && <img {...responsive(program.image.url, program.image.thumbUrl)} sizes="(max-width: 560px) 100vw, (max-width: 1080px) 50vw, 25vw" alt="" loading="lazy" />}
        <span className="program-card__num">{String(index + 1).padStart(2, '0')}</span>
      </div>
      <div className="program-card__body">
        <h3>{program.title}</h3>
        <p>{program.summary}</p>
        <Link to={`/programs#${program.slug}`} className="program-card__link" aria-label={`Learn more about ${program.title}`}>
          Learn more <ArrowRight size={16} aria-hidden />
        </Link>
      </div>
    </article>
  );
}

export function CoachCard({ coach }) {
  return (
    <article className="coach-card">
      <div className="coach-card__photo">
        {coach.photo?.url && <img {...responsive(coach.photo.url, coach.photo.thumbUrl)} sizes="(max-width: 600px) 50vw, 25vw" alt={`${coach.name}, ${coach.designation || 'coach'}`} loading="lazy" />}
        {coach.experience && <span className="coach-card__exp">{coach.experience} experience</span>}
      </div>
      <div className="coach-card__body">
        <h3>{coach.name}</h3>
        {coach.designation && <p className="coach-card__role">{coach.designation}</p>}
        {coach.specialization && <p className="coach-card__spec">{coach.specialization}</p>}
      </div>
    </article>
  );
}

export function Stars({ rating }) {
  return (
    <div className="testimonial__stars" role="img" aria-label={`Rated ${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={16} className={i <= rating ? '' : 'off'} fill="currentColor" aria-hidden />
      ))}
    </div>
  );
}

export function TestimonialCard({ t }) {
  return (
    <figure className="testimonial" style={{ margin: 0 }}>
      <Quote size={40} className="testimonial__quote" aria-hidden />
      <Stars rating={t.rating} />
      <blockquote className="testimonial__text">“{t.text}”</blockquote>
      <figcaption className="testimonial__who">
        <span className="avatar">{initials(t.name)}</span>
        <span>
          <strong>{t.name}</strong>
          {t.roleLabel && <span>{t.roleLabel}</span>}
        </span>
      </figcaption>
    </figure>
  );
}

export function FixtureItem({ m }) {
  const d = new Date(m.date);
  return (
    <article className="fixture">
      <div className="fixture__date" aria-hidden>
        <strong>{d.toLocaleDateString('en-IN', { day: '2-digit', timeZone: 'UTC' })}</strong>
        <span>{d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit', timeZone: 'UTC' })}</span>
      </div>
      <div>
        <h3 className="fixture__title">{m.title}</h3>
        <div className="fixture__meta">
          <span><Calendar size={14} aria-hidden /> {date(m.date)}</span>
          {m.venue && <span><MapPin size={14} aria-hidden /> {m.venue}</span>}
          {(m.teamName || m.opponent) && <span>{m.teamName || '3S Sports'} vs {m.opponent || 'TBC'}</span>}
          {m.tournament?.name && <span><Trophy size={14} aria-hidden /> {m.tournament.name}</span>}
        </div>
        {m.result && (m.result.ourScore || m.result.summary) && (
          <p className="fixture__score">
            {m.result.ourScore && <strong>{m.result.ourScore}</strong>}
            {m.result.opponentScore && <> vs {m.result.opponentScore}</>}
            {m.result.summary && <span className="muted"> — {m.result.summary}</span>}
          </p>
        )}
      </div>
      <div>{m.result?.outcome ? <StatusBadge status={m.result.outcome} /> : <StatusBadge status={m.status} />}</div>
    </article>
  );
}

export function EventCard({ e, onEnquire }) {
  const upcoming = new Date(e.startDate) >= new Date(new Date().toDateString());
  return (
    <article className="event-card">
      {e.image?.url && <div className="event-card__media"><img src={mediaUrl(e.image.url)} alt="" loading="lazy" /></div>}
      <div className="event-card__body">
        <StatusBadge status={upcoming ? 'upcoming' : 'completed'} label={upcoming ? 'Upcoming' : 'Past event'} />
        <h3>{e.title}</h3>
        <div className="fixture__meta">
          <span><Calendar size={14} aria-hidden /> {date(e.startDate)}{e.endDate ? ` – ${date(e.endDate)}` : ''}</span>
          {e.venue && <span><MapPin size={14} aria-hidden /> {e.venue}</span>}
        </div>
        {e.description && <p>{e.description}</p>}
        {upcoming && e.registrationOpen && onEnquire && (
          <div className="event-card__foot">
            <button type="button" className="btn btn--primary btn--sm" onClick={() => onEnquire(e)}>Register interest</button>
          </div>
        )}
      </div>
    </article>
  );
}
