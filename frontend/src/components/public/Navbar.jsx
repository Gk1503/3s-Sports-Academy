import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';

export const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About' },
  { to: '/facilities', label: 'Facilities' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/contact', label: 'Contact' },
];

export function Brand({ light = true, showText = true }) {
  return (
    <Link to="/" className="brand">
      <img src="/media/brand/logo-nav.png" alt="3S Sports Cricket Academy logo" className="brand__logo" width="434" height="480" />
      {showText ? (
        <span className="brand__text" style={light ? undefined : { color: 'var(--ink-800)' }}>
          <span className="brand__name">3S <span>SPORTS</span></span>{' '}
          <span className="brand__sub">Cricket Academy</span>
          <span className="visually-hidden"> — home</span>
        </span>
      ) : (
        <span className="visually-hidden">3S Sports Cricket Academy — home</span>
      )}
    </Link>
  );
}

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      // Slide away while scrolling down, come back on any scroll up (or near the top).
      if (y < 120) setHidden(false);
      else if (y > last + 6) setHidden(true);
      else if (y < last - 6) setHidden(false);
      last = y;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <>
    {/* On the homepage the bar sits transparently over the hero video until the visitor scrolls. */}
    <header className={`nav ${scrolled ? 'nav--scrolled' : ''} ${hidden && !open ? 'nav--hidden' : ''} ${pathname === '/' && !scrolled ? 'nav--overlay' : ''}`}>
      <div className="container nav__inner">
        <Brand />
        <nav aria-label="Main">
          <ul className="nav__links">
            {NAV_LINKS.map((l) => (
              <li key={l.to}>
                <NavLink to={l.to} end={l.end} className="nav__link">{l.label}</NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <Link to="/contact" className="nav__cta">Join Now</Link>
        <button type="button" className="nav__toggle" aria-label="Open menu" aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(true)}>
          <Menu size={22} />
        </button>
      </div>
    </header>
    {/* The drawer lives outside <header>: the header's backdrop-filter would otherwise trap its fixed positioning. */}
    {open && (
          <>
            <div className="drawer-backdrop drawer-backdrop--anim" onClick={() => setOpen(false)} />
            <nav id="mobile-menu" className="drawer drawer--anim" aria-label="Mobile">
              <div className="drawer__head">
                <Brand showText={false} />
                <button type="button" className="drawer__close" aria-label="Close menu" onClick={() => setOpen(false)}><X size={22} /></button>
              </div>
              {NAV_LINKS.map((l) => (
                <NavLink key={l.to} to={l.to} end={l.end} className="drawer__link" onClick={() => setOpen(false)}>{l.label}</NavLink>
              ))}
            </nav>
          </>
        )}
    </>
  );
}
