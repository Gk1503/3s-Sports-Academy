import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout';
import { RequireAuth } from './components/portal/RequireAuth';
import { PageLoader } from './components/ui/Feedback';
import { useAuth } from './context/AuthContext';
import HomePage from './pages/public/HomePage';

const A = ['admin'];
const MANAGERS = ['admin', 'senior_coach'];
const STAFF = ['admin', 'senior_coach', 'coach'];

// Public pages (home is eager for the fastest first paint)
const AboutPage = lazy(() => import('./pages/public/AboutPage'));
const ProgramsPage = lazy(() => import('./pages/public/ProgramsPage'));
const CoachesPage = lazy(() => import('./pages/public/CoachesPage'));
const FacilitiesPage = lazy(() => import('./pages/public/FacilitiesPage'));
const GalleryPage = lazy(() => import('./pages/public/GalleryPage'));
const MatchesEventsPage = lazy(() => import('./pages/public/MatchesEventsPage'));
const ContactPage = lazy(() => import('./pages/public/ContactPage'));
const JoinPage = lazy(() => import('./pages/public/JoinPage'));
const PrivacyPage = lazy(() => import('./pages/public/LegalPages').then((m) => ({ default: m.PrivacyPage })));
const TermsPage = lazy(() => import('./pages/public/LegalPages').then((m) => ({ default: m.TermsPage })));
const NotFoundPage = lazy(() => import('./pages/public/NotFoundPage'));
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));

// Portal
const PortalLayout = lazy(() => import('./layouts/PortalLayout'));
const DashboardPage = lazy(() => import('./features/dashboard/DashboardPage'));
const StudentsPage = lazy(() => import('./features/students/StudentsPage'));
const StudentProfilePage = lazy(() => import('./features/students/StudentProfilePage'));
const CoachesAdminPage = lazy(() => import('./features/coaches/CoachesPage'));
const CoachDetailPage = lazy(() => import('./features/coaches/CoachDetailPage'));
const BatchesPage = lazy(() => import('./features/batches/BatchesPage'));
const BatchDetailPage = lazy(() => import('./features/batches/BatchDetailPage'));
const AttendancePage = lazy(() => import('./features/attendance/AttendancePage'));
const FeesPage = lazy(() => import('./features/fees/FeesPage'));
const ReceiptPage = lazy(() => import('./features/fees/ReceiptPage'));
const ProgramsAdminPage = lazy(() => import('./features/content/ProgramsAdminPage'));
const TrainingPage = lazy(() => import('./features/training/TrainingPage'));
const PerformancePage = lazy(() => import('./features/performance/PerformancePage'));
const MatchesPage = lazy(() => import('./features/matches/MatchesPage'));
const EventsAdminPage = lazy(() => import('./features/content/EventsAdminPage'));
const GalleryAdminPage = lazy(() => import('./features/gallery/GalleryAdminPage'));
const EnquiriesPage = lazy(() => import('./features/enquiries/EnquiriesPage'));
const AnnouncementsPage = lazy(() => import('./features/communication/AnnouncementsPage'));
const NotificationsPage = lazy(() => import('./features/communication/NotificationsPage'));
const ReportsPage = lazy(() => import('./features/reports/ReportsPage'));
const UsersPage = lazy(() => import('./features/users/UsersPage'));
const SettingsPage = lazy(() => import('./features/content/SettingsPage'));
const AccountPage = lazy(() => import('./features/users/AccountPage'));

/** Notification links like /portal/my-fees resolve to the right page for each role. */
function RoleAlias({ tab, staffTo }) {
  const { user } = useAuth();
  const { search } = useLocation();
  if (user.role === 'athlete') return <Navigate to={`/portal/me${tab ? `?tab=${tab}` : ''}`} replace />;
  return <Navigate to={`${staffTo}${search}`} replace />;
}

const guard = (roles, el) => <RequireAuth roles={roles}>{el}</RequireAuth>;

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<HomePage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="academy" element={<Navigate to="/about" replace />} />
          <Route path="programs" element={<ProgramsPage />} />
          <Route path="coaches" element={<CoachesPage />} />
          <Route path="facilities" element={<FacilitiesPage />} />
          <Route path="gallery" element={<GalleryPage />} />
          <Route path="matches-events" element={<MatchesEventsPage />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="join" element={<JoinPage />} />
          <Route path="privacy" element={<PrivacyPage />} />
          <Route path="terms" element={<TermsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route path="login" element={<LoginPage />} />
        {/* Legacy dashboard URLs from the previous site */}
        <Route path="student-dashboard" element={<Navigate to="/portal" replace />} />
        <Route path="coach-dashboard" element={<Navigate to="/portal" replace />} />
        <Route path="srcoach-dashboard" element={<Navigate to="/portal" replace />} />

        <Route path="portal" element={<RequireAuth><PortalLayout /></RequireAuth>}>
          <Route index element={<DashboardPage />} />
          <Route path="account" element={<AccountPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="announcements" element={<AnnouncementsPage />} />

          <Route path="me" element={guard(['athlete'], <StudentProfilePage self />)} />
          <Route path="my-attendance" element={<RoleAlias tab="attendance" staffTo="/portal/attendance" />} />
          <Route path="my-fees" element={<RoleAlias tab="fees" staffTo="/portal/fees" />} />
          <Route path="my-training" element={<RoleAlias tab="training" staffTo="/portal/training" />} />
          <Route path="my-matches" element={<RoleAlias tab="matches" staffTo="/portal/matches" />} />
          <Route path="receipts/:id" element={guard(['admin', 'athlete'], <ReceiptPage />)} />

          <Route path="students" element={guard(STAFF, <StudentsPage />)} />
          <Route path="students/:id" element={guard(STAFF, <StudentProfilePage />)} />
          <Route path="coaches" element={guard(MANAGERS, <CoachesAdminPage />)} />
          <Route path="coaches/:id" element={guard(MANAGERS, <CoachDetailPage />)} />
          <Route path="batches" element={guard(STAFF, <BatchesPage />)} />
          <Route path="batches/:id" element={guard(STAFF, <BatchDetailPage />)} />
          <Route path="attendance" element={guard(STAFF, <AttendancePage />)} />
          <Route path="training" element={guard(STAFF, <TrainingPage />)} />
          <Route path="performance" element={guard(STAFF, <PerformancePage />)} />
          <Route path="matches" element={guard(STAFF, <MatchesPage />)} />
          <Route path="reports" element={guard(MANAGERS, <ReportsPage />)} />

          <Route path="fees" element={guard(A, <FeesPage />)} />
          <Route path="programs" element={guard(A, <ProgramsAdminPage />)} />
          <Route path="events" element={guard(A, <EventsAdminPage />)} />
          <Route path="gallery" element={guard(A, <GalleryAdminPage />)} />
          <Route path="enquiries" element={guard(A, <EnquiriesPage />)} />
          <Route path="users" element={guard(A, <UsersPage />)} />
          <Route path="settings" element={guard(A, <SettingsPage />)} />
          <Route path="*" element={<Navigate to="/portal" replace />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
