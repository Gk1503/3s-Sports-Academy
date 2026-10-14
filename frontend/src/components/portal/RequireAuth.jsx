import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { PageLoader, EmptyState } from '../ui/Feedback';
import { ShieldAlert } from 'lucide-react';

/** Route guard. UI-level only — every API endpoint enforces the same rules server side. */
export function RequireAuth({ roles, children }) {
  const { status, user } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <PageLoader />;
  if (status !== 'authenticated') return <Navigate to="/login" state={{ from: location }} replace />;
  if (user.mustChangePassword && location.pathname !== '/portal/account') return <Navigate to="/portal/account" replace />;
  if (roles && !roles.includes(user.role)) {
    return <EmptyState icon={ShieldAlert} title="You don't have access to this page" message="If you think this is a mistake, contact the academy administrator." />;
  }
  return children ?? <Outlet />;
}
