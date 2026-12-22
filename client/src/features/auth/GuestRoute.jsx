import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';

/** Sign-in and registration. Anyone with a session is sent on: to the page they first asked for, or the dashboard. */
export default function GuestRoute() {
  const { user, ready } = useAuth();
  const { state } = useLocation();
  if (!ready) return <LoadingState label="Restoring your session…" fullScreen />;
  if (user) return <Navigate to={state?.from ? `${state.from.pathname}${state.from.search ?? ''}` : '/dashboard'} replace />;
  return <Outlet />;
}
