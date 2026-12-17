import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import '../../styles/cricket.css';

/** Small inline-SVG cricket illustrations used as decoration (always aria-hidden). */

export function BallSvg({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden focusable="false">
      <defs>
        <radialGradient id="ball-g" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#ff5a4d" />
          <stop offset="0.55" stopColor="#d41f1f" />
          <stop offset="1" stopColor="#8f0f12" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill="url(#ball-g)" />
      <path d="M10 14c12 8 12 28 0 36M54 14c-12 8-12 28 0 36" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity="0.95" />
      <path d="M13 18l4-2M15 24l5-1M16 31h5M15 38l5 1M13 44l4 2M51 18l-4-2M49 24l-5-1M48 31h-5M49 38l-5 1M51 44l-4 2" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0.9" />
    </svg>
  );
}

export function StumpsSvg({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 80 120" aria-hidden focusable="false">
      <g fill="#f1d9a0" stroke="#b88a3a" strokeWidth="1.5">
        <rect x="14" y="14" width="8" height="104" rx="3" />
        <rect x="36" y="14" width="8" height="104" rx="3" />
        <rect x="58" y="14" width="8" height="104" rx="3" />
      </g>
      <g className="stumps__bails" fill="#ccff00" stroke="#7aa000" strokeWidth="1.2">
        <rect className="stumps__bail stumps__bail--l" x="12" y="6" width="26" height="6" rx="3" />
        <rect className="stumps__bail stumps__bail--r" x="42" y="6" width="26" height="6" rx="3" />
      </g>
    </svg>
  );
}

export function BatSvg({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 60 200" aria-hidden focusable="false">
      <rect x="25" y="0" width="10" height="62" rx="5" fill="#3b2a1a" />
      <rect x="25" y="14" width="10" height="5" fill="#ccff00" />
      <rect x="25" y="24" width="10" height="5" fill="#ccff00" />
      <path d="M12 62h36l4 118a10 10 0 0 1-10 11H18a10 10 0 0 1-10-11z" fill="#e6bf7a" stroke="#a97a2d" strokeWidth="2" />
      <path d="M30 70v112" stroke="#a97a2d" strokeWidth="2" opacity="0.5" />
    </svg>
  );
}

/** Ball rolling & bouncing towards the stumps, which lose their bails (CSS loop in about.css). */
export function PitchScene({ hero = false }) {
  return (
    <div className={`ab-pitch ${hero ? 'ab-pitch--hero' : ''}`} aria-hidden>
      <div className="ab-pitch__crease" />
      <div className="ab-pitch__ball"><div className="ab-pitch__bounce"><BallSvg className="ab-pitch__spin" /></div><span className="ab-pitch__shadow" /></div>
      <StumpsSvg className="ab-pitch__stumps stumps" />
    </div>
  );
}

/** Stitched seam line with a ball in the middle. */
export function SeamDivider({ tone = 'dark' }) {
  return (
    <div className={`ab-seam ab-seam--${tone}`} aria-hidden>
      <span className="ab-seam__line" />
      <BallSvg className="ab-seam__ball" />
      <span className="ab-seam__line" />
    </div>
  );
}

/** Bat swings, ball is launched over the rope and "SIX!" pops (CSS loop). */
export function SixScene() {
  return (
    <div className="ab-six" aria-hidden>
      <BatSvg className="ab-six__bat" />
      <BallSvg className="ab-six__ball" />
      <span className="ab-six__text">SIX!</span>
    </div>
  );
}

/** Ball whizzing across the section now and then. */
export function FlyBy() {
  return <div className="cricket-flyby" aria-hidden><span className="cricket-flyby__ball"><BallSvg /></span></div>;
}

/** Two crossed bats with a ball, gently swaying. */
export function CrossedBats() {
  return (
    <div className="cricket-bats" aria-hidden>
      <BatSvg className="cricket-bats__b cricket-bats__b--l" />
      <BatSvg className="cricket-bats__b cricket-bats__b--r" />
      <BallSvg className="cricket-bats__ball" />
    </div>
  );
}

/** Ball dropping and bouncing with a shadow. */
export function BouncingBall() {
  return (
    <div className="cricket-drop" aria-hidden>
      <span className="cricket-drop__ball"><BallSvg /></span>
      <span className="cricket-drop__shadow" />
    </div>
  );
}

/** Closing call-to-action strip with the bat-and-ball "SIX!" animation. */
export function JoinCta() {
  return (
    <section className="ab-cta">
      <SixScene />
      <div className="container ab-cta__inner">
        <h2>Ready to <em>build your game?</em></h2>
        <p>Come down for a trial session and meet the coaches.</p>
        <Link to="/contact" className="ab-cta__btn">Join the academy <ArrowRight size={20} aria-hidden /></Link>
      </div>
    </section>
  );
}

/** Full-width cricket pitch strip: a ball is bowled down the pitch, bounces and knocks the bails off (8s loop). */
export function PitchStrip() {
  return (
    <div className="pstrip" aria-hidden>
      <div className="pstrip__grass" />
      <div className="pstrip__pitch">
        <span className="pstrip__crease pstrip__crease--l" />
        <span className="pstrip__crease pstrip__crease--r" />
        <span className="pstrip__line" />
      </div>
      <StumpsSvg className="pstrip__stumps pstrip__stumps--l stumps" />
      <StumpsSvg className="pstrip__stumps pstrip__stumps--r stumps" />
      <div className="pstrip__ball"><div className="ab-pitch__bounce"><BallSvg className="ab-pitch__spin" /></div><span className="ab-pitch__shadow" /></div>
    </div>
  );
}
