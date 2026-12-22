import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';

/**
 * Pages behind sign-in. A visitor without a session goes to the sign-in page and returns to the page they
 * wanted afterwards. After a deliberate log-out that address is not kept, so the next person starts fresh.
 */
export default function ProtectedRoute() {
  const { user, ready, signedOut } = useAuth();
  const location = useLocation();
  if (!ready) return <LoadingState label="Restoring your session…" fullScreen />;
  if (!user) return <Navigate to="/login" state={signedOut ? { signedOut: true } : { from: location }} replace />;
  return <Outlet />;
}
