import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from '../features/auth/AuthContext.jsx';
import GuestRoute from '../features/auth/GuestRoute.jsx';
import ProtectedRoute from '../features/auth/ProtectedRoute.jsx';
import AppLayout from '../components/layout/AppLayout.jsx';
import LoadingState from '../components/common/LoadingState.jsx';
import NotFoundPage from '../pages/NotFoundPage.jsx';

const DashboardPage = lazy(() => import('../pages/DashboardPage.jsx'));
const ApplicationsPage = lazy(() => import('../pages/ApplicationsPage.jsx'));
const ApplicationFormPage = lazy(() => import('../pages/ApplicationFormPage.jsx'));
const ApplicationDetailsPage = lazy(() => import('../pages/ApplicationDetailsPage.jsx'));
const LoginPage = lazy(() => import('../pages/LoginPage.jsx'));
const RegisterPage = lazy(() => import('../pages/RegisterPage.jsx'));

/** Unknown addresses: signed-in people keep the navigation around the message, everyone else gets the message alone. */
function UnknownRoute() {
  const { user, ready } = useAuth();
  if (!ready) return <LoadingState label="Restoring your session…" fullScreen />;
  return user ? <AppLayout><NotFoundPage /></AppLayout> : <main className="page page-standalone"><NotFoundPage /></main>;
}

export default function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<LoadingState label="Opening InternTrack…" fullScreen />}>
        <Routes>
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/applications" element={<ApplicationsPage />} />
              <Route path="/applications/new" element={<ApplicationFormPage />} />
              <Route path="/applications/:id/edit" element={<ApplicationFormPage />} />
              <Route path="/applications/:id" element={<ApplicationDetailsPage />} />
            </Route>
          </Route>
          <Route path="*" element={<UnknownRoute />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  );
}
