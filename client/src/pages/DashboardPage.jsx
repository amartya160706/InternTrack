import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, RefreshCw } from 'lucide-react';
import api from '../lib/api.js';
import { getErrorMessage } from '../lib/format.js';
import LoadingState from '../components/common/LoadingState.jsx';
import StatsCards from '../features/dashboard/StatsCards.jsx';
import RecentApplications from '../features/dashboard/RecentApplications.jsx';

const StatusChart = lazy(() => import('../features/dashboard/StatusChart.jsx'));

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  const load = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/applications/stats', { signal });
      setStats(data);
    } catch (requestError) {
      if (requestError.code !== 'ERR_CANCELED') setError(getErrorMessage(requestError, 'Could not load dashboard statistics.'));
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load, retry]);

  if (loading && !stats) return <div className="page-content"><LoadingState label="Loading your dashboard…" /></div>;
  if (error && !stats) return <div className="page-content"><div className="form-alert page-alert" role="alert">{error}<button className="text-button" type="button" onClick={() => setRetry((value) => value + 1)}><RefreshCw size={15} /> Retry</button></div></div>;

  return <div className="page-content dashboard-content">
    <div className="page-intro"><div><p className="welcome-eyebrow">YOUR SEARCH, IN FOCUS</p><h2>Welcome back</h2><p>A clear view of the opportunities moving your way.</p></div><Link to="/applications/new" className="button button-primary"><Plus size={17} /> Add application</Link></div>
    {error && <div className="form-alert" role="alert">{error}</div>}
    {stats && <><StatsCards stats={stats} /><div className="dashboard-grid"><Suspense fallback={<div className="surface-card chart-card"><LoadingState label="Preparing status chart…" /></div>}><StatusChart statusCounts={stats.statusCounts} /></Suspense><RecentApplications applications={stats.recentApplications || []} /></div></>}
  </div>;
}
