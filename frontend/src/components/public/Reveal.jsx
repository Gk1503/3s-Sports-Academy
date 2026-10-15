import { useRef } from 'react';
import { useInViewOnce } from '../../hooks/useMotion';

/**
 * Subtle fade-up when the element scrolls into view (CSS transition, see .reveal in site.css).
 * Reduced-motion users get the content immediately with no movement.
 */
export function Reveal({ children, delay = 0, as: Comp = 'div', className = '', style, ...rest }) {
  const ref = useRef(null);
  const inView = useInViewOnce(ref, { rootMargin: '0px 0px -60px 0px' });
  return (
    <Comp ref={ref} className={`reveal ${inView ? 'is-in' : ''} ${className}`.trim()} style={{ ...style, '--reveal-delay': `${delay}s` }} {...rest}>
      {children}
    </Comp>
  );
}

export function SectionHead({ eyebrow, title, text, center, wide, children }) {
  return (
    <Reveal className={`section-head ${center ? 'section-head--center' : ''} ${children ? 'section-head--split' : ''} ${wide ? 'section-head--wide' : ''}`}>
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2>{title}</h2>
        {text && <p>{text}</p>}
      </div>
      {children}
    </Reveal>
  );
}

export function PageHero({ title, text, image, eyebrow, wide }) {
  return (
    <section className={`page-hero ${wide ? 'page-hero--wide' : ''}`}>
      {image && (
        <div className="page-hero__bg" aria-hidden>
          <img src={image} alt="" />
        </div>
      )}
      <div className="container">
        <div className="page-hero__inner">
          {eyebrow && <span className="eyebrow">{eyebrow}</span>}
          <h1>{title}</h1>
          {text && <p>{text}</p>}
        </div>
      </div>
    </section>
  );
}
