import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from '../components/public/Navbar';
import { Footer } from '../components/public/Footer';
import { CricketCursor } from '../components/public/CricketCursor';
import { IntroGate } from '../components/public/IntroGate';
import { PageLoader } from '../components/ui/Feedback';

/** Scrolls to top on navigation, or to the #hash target once it renders. */
function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return undefined;
    }
    let tries = 0;
    const t = setInterval(() => {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el || tries++ > 20) {
        clearInterval(t);
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
    return () => clearInterval(t);
  }, [pathname, hash]);
  return null;
}

export default function PublicLayout() {
  return (
    // .site scopes the public brand layer (styles/site.css) so the portal keeps its own design.
    <div className="site">
      <a href="#main" className="skip-link">Skip to content</a>
      <ScrollManager />
      <Navbar />
      <main id="main" tabIndex={-1}>
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <IntroGate />
      <CricketCursor />
    </div>
  );
}
