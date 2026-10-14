import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X, LayoutDashboard, LogIn } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui/Button';

export const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About' },
  { to: '/programs', label: 'Programs' },
  { to: '/coaches', label: 'Coaches' },
  { to: '/facilities', label: 'Facilities' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/matches-events', label: 'Matches & Events' },
  { to: '/contact', label: 'Contact' },
];

export function Brand({ light = true }) {
  return (
    <Link to="/" className="brand">
      <img src="/media/brand/logo-192.png" alt="" className="brand__logo" width="76" height="76" />
      <span className="brand__text" style={light ? undefined : { color: 'var(--navy-800)' }}>
        <span className="brand__name">3S <span>SPORTS</span></span>{' '}
        <span className="brand__sub">Cricket Academy</span>
        <span className="visually-hidden"> — home</span>
      </span>
    </Link>
  );
}

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { status } = useAuth();
  const { pathname } = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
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

  const portal = status === 'authenticated';
  return (
    // On the homepage the bar sits transparently over the hero video until the visitor scrolls.
    <header className={`nav ${scrolled ? 'nav--scrolled' : ''} ${pathname === '/' && !scrolled ? 'nav--overlay' : ''}`}>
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
        <div className="nav__actions nav__actions--desktop">
          <Button variant="light" size="sm" to={portal ? '/portal' : '/login'} icon={portal ? LayoutDashboard : LogIn}>{portal ? 'Portal' : 'Login'}</Button>
          <Button size="sm" to="/join">Join the Academy</Button>
        </div>
        <button type="button" className="nav__toggle" aria-label="Open menu" aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(true)}>
          <Menu size={22} />
        </button>
      </div>
      {open && (
          <>
            <div className="drawer-backdrop drawer-backdrop--anim" onClick={() => setOpen(false)} />
            <nav id="mobile-menu" className="drawer drawer--anim" aria-label="Mobile">
              <div className="drawer__head">
                <Brand />
                <button type="button" className="drawer__close" aria-label="Close menu" onClick={() => setOpen(false)}><X size={22} /></button>
              </div>
              {NAV_LINKS.map((l) => (
                <NavLink key={l.to} to={l.to} end={l.end} className="drawer__link" onClick={() => setOpen(false)}>{l.label}</NavLink>
              ))}
              <div className="drawer__actions">
                <Button to="/join" block onClick={() => setOpen(false)}>Join the Academy</Button>
                <Button variant="light" to={portal ? '/portal' : '/login'} block onClick={() => setOpen(false)}>{portal ? 'Go to Portal' : 'Login'}</Button>
              </div>
            </nav>
          </>
        )}
    </header>
  );
}
