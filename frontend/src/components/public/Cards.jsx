import { Quote, Star } from 'lucide-react';
import { initials } from '../../utils/format';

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
