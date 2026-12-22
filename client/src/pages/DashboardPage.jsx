import { useEffect, useState } from 'react';
import api from '../lib/api.js';
import { getErrorMessage } from '../lib/format.js';
import Alert from '../components/common/Alert.jsx';
import LoadingState from '../components/common/LoadingState.jsx';
import { useAuth } from '../features/auth/AuthContext.jsx';
import RecentApplications from '../features/dashboard/RecentApplications.jsx';
import StatusPipeline from '../features/dashboard/StatusPipeline.jsx';
import WelcomePanel from '../features/dashboard/WelcomePanel.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useScrollMemory from '../hooks/useScrollMemory.js';

function DashboardSkeleton() {
  return <div className="dashboard-grid"><div className="card skeleton-card" /><div className="card skeleton-card" /></div>;
}

export default function DashboardPage() {
  useDocumentTitle('Dashboard');
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useScrollMemory(Boolean(stats));

  useEffect(() => {
    const controller = new AbortController();
    setError('');
    api.get('/applications/stats', { signal: controller.signal })
      .then(({ data }) => setStats(data))
      .catch((requestError) => { if (requestError.code !== 'ERR_CANCELED') setError(getErrorMessage(requestError, 'Could not load dashboard statistics.')); });
    return () => controller.abort();
  }, [attempt]);

  return (
    <>
      <WelcomePanel name={user.name} stats={stats} failed={Boolean(error)} />
      {error && <Alert tone="error" action={<button className="button button-secondary button-small" type="button" onClick={() => setAttempt((value) => value + 1)}>Try again</button>}>{error}</Alert>}
      {!stats && !error && <LoadingState label="Loading your dashboard…" skeleton={<DashboardSkeleton />} />}
      {stats && (
        <div className="dashboard-grid">
          <StatusPipeline statusCounts={stats.statusCounts} />
          <RecentApplications applications={stats.recentApplications ?? []} />
        </div>
      )}
    </>
  );
}
