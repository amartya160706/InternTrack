import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../features/auth/AuthContext.jsx';
import ProtectedRoute from '../features/auth/ProtectedRoute.jsx';
import AppLayout from '../components/layout/AppLayout.jsx';
import LoadingState from '../components/common/LoadingState.jsx';

const DashboardPage = lazy(() => import('../pages/DashboardPage.jsx'));
const ApplicationsPage = lazy(() => import('../pages/ApplicationsPage.jsx'));
const ApplicationFormPage = lazy(() => import('../pages/ApplicationFormPage.jsx'));
const ApplicationDetailsPage = lazy(() => import('../pages/ApplicationDetailsPage.jsx'));
const LoginPage = lazy(() => import('../pages/LoginPage.jsx'));
const RegisterPage = lazy(() => import('../pages/RegisterPage.jsx'));

function NotFoundPage() {
  return <main className="page-content"><section className="surface-card empty-state"><h1>Page not found</h1><p>That page may have moved or no longer exists.</p></section></main>;
}

export default function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<LoadingState label="Opening your workspace…" fullScreen />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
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
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  );
}
