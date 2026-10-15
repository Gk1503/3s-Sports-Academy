import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { Brand } from './Navbar';
import { SocialLinks } from './SocialLinks';
import { usePublicHome } from '../../hooks/usePublicHome';
import { telHref } from '../../utils/format';

export function Footer() {
  const { data } = usePublicHome();
  const s = data?.settings || {};
  const programs = data?.programs || [];
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div className="footer__about">
          <Brand />
          <p>3S SPORTS Cricket Academy – Empowering young talents with modern training, performance tracking, and match experience.</p>
          <SocialLinks social={s.social} />
        </div>
        <div>
          <h2 className="footer__title">Quick Links</h2>
          <ul>
            <li><Link to="/about">About the Academy</Link></li>
            <li><Link to="/facilities">Facilities</Link></li>
            <li><Link to="/gallery">Gallery</Link></li>
            <li><Link to="/contact">Contact</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="footer__title">Coaching Programs</h2>
          <ul>
            {programs.map((p) => (
              <li key={p._id}>{p.title}</li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="footer__title">Contact</h2>
          <ul className="footer__contact">
            {s.contact?.phone && <li><Phone size={16} aria-hidden /><a href={telHref(s.contact.phone)}>{s.contact.phone}</a></li>}
            {s.contact?.email && <li><Mail size={16} aria-hidden /><a href={`mailto:${s.contact.email}`}>{s.contact.email}</a></li>}
            {(s.contact?.address || s.contact?.mapLabel) && <li><MapPin size={16} aria-hidden /><span>{s.contact.address || s.contact.mapLabel}</span></li>}
          </ul>
        </div>
      </div>
      <div className="container footer__bottom">
        <span>© {new Date().getFullYear()} 3S SPORTS Cricket Academy. All rights reserved.{s.footerCredit ? ` ${s.footerCredit}` : ''}</span>
        <nav aria-label="Legal">
          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/terms">Terms &amp; Conditions</Link>
        </nav>
      </div>
    </footer>
  );
}
