import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout';
import { PageLoader } from './components/ui/Feedback';
import HomePage from './pages/public/HomePage';

// Home is eager for the fastest first paint; other pages load on demand.
const AboutPage = lazy(() => import('./pages/public/AboutPage'));
const FacilitiesPage = lazy(() => import('./pages/public/FacilitiesPage'));
const GalleryPage = lazy(() => import('./pages/public/GalleryPage'));
const ContactPage = lazy(() => import('./pages/public/ContactPage'));
const PrivacyPage = lazy(() => import('./pages/public/LegalPages').then((m) => ({ default: m.PrivacyPage })));
const TermsPage = lazy(() => import('./pages/public/LegalPages').then((m) => ({ default: m.TermsPage })));
const NotFoundPage = lazy(() => import('./pages/public/NotFoundPage'));

// Addresses of removed pages (and the old site) that may still be bookmarked or linked.
const REDIRECTS = [
  ['academy', '/about'],
  ['programs', '/#programs'],
  ['coaches', '/#coaches'],
  ['matches-events', '/'],
  ['join', '/contact'],
  ['login', '/'],
  ['portal/*', '/'],
  ['student-dashboard', '/'],
  ['coach-dashboard', '/'],
  ['srcoach-dashboard', '/'],
];

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<HomePage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="facilities" element={<FacilitiesPage />} />
          <Route path="gallery" element={<GalleryPage />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="privacy" element={<PrivacyPage />} />
          <Route path="terms" element={<TermsPage />} />
          {REDIRECTS.map(([from, to]) => <Route key={from} path={from} element={<Navigate to={to} replace />} />)}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
