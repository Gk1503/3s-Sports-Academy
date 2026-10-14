import { Suspense, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, Globe, KeyRound } from 'lucide-react';
import { useAuth, ROLE_LABELS } from '../context/AuthContext';
import { NAV } from '../components/portal/navConfig';
import { NotificationBell } from '../components/portal/NotificationBell';
import { Brand } from '../components/public/Navbar';
import { Avatar } from '../components/ui/misc';
import { PageLoader } from '../components/ui/Feedback';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { useSeo } from '../hooks/useSeo';
// Portal styles load with the (lazy) portal chunk so public pages don't block on them.
import '../styles/portal.css';

function isActive(location, to, end) {
  const [path, query] = to.split('?');
  if (query) return location.pathname === path && location.search === `?${query}`;
  if (path === '/portal/me') return location.pathname === path && !location.search.includes('tab=');
  return end ? location.pathname === path : location.pathname === path || location.pathname.startsWith(`${path}/`);
}

export default function PortalLayout() {
  const { user, logout } = useAuth();
  useSeo({ noindex: true });
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const groups = NAV.map((g) => ({ ...g, items: g.items.filter((i) => i.roles.includes(user.role)) })).filter((g) => g.items.length);

  return (
    <div className="portal">
      <a href="#portal-main" className="skip-link">Skip to content</a>
      {open && <div className="drawer-backdrop" onClick={() => setOpen(false)} aria-hidden />}
      <aside className={`sidebar ${open ? 'sidebar--open' : ''}`} aria-label="Portal navigation">
        <div className="sidebar__brand"><Brand /></div>
        <nav className="sidebar__nav">
          {groups.map((g) => (
            <div key={g.group} className="sidebar__group">
              <p className="sidebar__group-label">{g.group}</p>
              {g.items.map(({ to, label, icon: Icon, end }) => (
                <NavLink key={to} to={to} className={() => `sidebar__link ${isActive(location, to, end) ? 'active' : ''}`} aria-current={isActive(location, to, end) ? 'page' : undefined} onClick={() => setOpen(false)}>
                  <Icon size={18} aria-hidden /> {label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar__foot">
          <NavLink to="/" className="sidebar__link"><Globe size={18} aria-hidden /> View website</NavLink>
          <button type="button" className="sidebar__link" style={{ width: '100%', background: 'none', border: 0 }} onClick={async () => { await logout(); navigate('/login'); }}>
            <LogOut size={18} aria-hidden /> Sign out
          </button>
        </div>
      </aside>
      <div className="portal__main">
        <header className="topbar">
          <button type="button" className="topbar__icon-btn topbar__menu" aria-label="Open navigation" onClick={() => setOpen(true)}><Menu size={18} /></button>
          <div className="topbar__spacer" />
          <NotificationBell />
          <NavLink to="/portal/account" className="topbar__user" aria-label="Account settings">
            <Avatar name={user.name} />
            <span className="topbar__user-text">
              <strong>{user.name}</strong>
              <span>{ROLE_LABELS[user.role]}</span>
            </span>
            <KeyRound size={14} aria-hidden style={{ color: 'var(--muted)', marginRight: 4 }} />
          </NavLink>
        </header>
        <main id="portal-main" className="portal__content" tabIndex={-1}>
          <ErrorBoundary key={location.pathname}>
            <Suspense fallback={<PageLoader />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
