import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ClipboardList, Plus } from 'lucide-react';
import api from '../lib/api.js';
import { getErrorMessage } from '../lib/format.js';
import ApplicationFilters from '../features/applications/ApplicationFilters.jsx';
import ApplicationTable from '../features/applications/ApplicationTable.jsx';
import LoadingState from '../components/common/LoadingState.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

export default function ApplicationsPage() {
  useDocumentTitle('Applications');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [sortBy, setSortBy] = useState('applicationDate');
  const [order, setOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ applications: [], pagination: { totalRecords: 0, totalPages: 0, currentPage: 1, limit: 10 } });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const hasLoaded = useRef(false);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [notice, setNotice] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (location.state?.notice) {
      setNotice(location.state.notice);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      // First load shows a spinner; later loads keep the current rows on screen (dimmed) so typing in the search box does not flash.
      setLoading(!hasLoaded.current);
      setRefreshing(hasLoaded.current);
      setError('');
      try {
        const { data } = await api.get('/applications', {
          params: { search: search || undefined, status: status || undefined, sortBy, order, page, limit: 10 },
          signal: controller.signal,
        });
        setResult(data);
        hasLoaded.current = true;
      } catch (requestError) {
        if (requestError.code !== 'ERR_CANCELED') setError(getErrorMessage(requestError, 'Could not load applications.'));
      } finally {
        if (!controller.signal.aborted) { setLoading(false); setRefreshing(false); }
      }
    }, 180);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [search, status, sortBy, order, page, retry]);

  const hasFilters = Boolean(search || status || sortBy !== 'applicationDate' || order !== 'desc');
  function clearFilters() {
    setSearch(''); setStatus(''); setSortBy('applicationDate'); setOrder('desc'); setPage(1);
  }

  return <div className="page-content applications-content">
    {notice && <div className="success-alert" role="status">{notice}<button type="button" aria-label="Dismiss notification" onClick={() => setNotice('')}>×</button></div>}
    <div className="page-intro applications-intro"><div><p className="welcome-eyebrow">YOUR OPPORTUNITIES</p><h2>Every application, organized.</h2><p>Keep the details close and the next step clear.</p></div><Link to="/applications/new" className="button button-primary"><Plus size={17} /> Add application</Link></div>
    <ApplicationFilters search={search} status={status} sortBy={sortBy} order={order} onSearch={(value) => { setSearch(value); setPage(1); }} onStatus={(value) => { setStatus(value); setPage(1); }} onSort={(value) => { setSortBy(value); setPage(1); }} onOrder={() => { setOrder((value) => value === 'desc' ? 'asc' : 'desc'); setPage(1); }} onClear={clearFilters} />
    <section className={`surface-card list-card${refreshing ? ' is-refreshing' : ''}`} aria-busy={refreshing}>
      <div className="list-heading"><div><h2>Applications</h2><p aria-live="polite">{loading || refreshing ? 'Updating your list…' : `${result.pagination.totalRecords} application${result.pagination.totalRecords === 1 ? '' : 's'} found`}</p></div></div>
      {loading ? <LoadingState label="Loading applications…" /> : error ? <div className="inline-error" role="alert"><p>{error}</p><button className="button button-quiet" type="button" onClick={() => setRetry((value) => value + 1)}>Try again</button></div> : result.applications.length ? <ApplicationTable applications={result.applications} onEdit={(application) => navigate(`/applications/${application._id}/edit`)} onDeleted={(application) => {
          setNotice(`${application.companyName} application deleted.`);
          // Deleting the only row on a later page would leave an empty page, so step back instead.
          if (result.applications.length === 1 && page > 1) setPage((value) => value - 1);
          else setRetry((value) => value + 1);
        }} /> : <div className="empty-state"><span className="empty-state-icon"><ClipboardList size={23} /></span><h3>{hasFilters ? 'No matching applications' : 'Your list is ready'}</h3><p>{hasFilters ? 'Try adjusting your search or filters.' : 'Add your first internship application to start tracking your progress.'}</p>{hasFilters ? <button className="button button-quiet" type="button" onClick={clearFilters}>Clear filters</button> : <Link className="button button-primary" to="/applications/new"><Plus size={17} /> Add an application</Link>}</div>}
      {!loading && !error && result.applications.length > 0 && <div className="pagination-bar"><span>Page {result.pagination.currentPage} of {Math.max(result.pagination.totalPages, 1)}</span><div><button type="button" className="button button-quiet button-small" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}><ChevronLeft size={16} /> Previous</button><button type="button" className="button button-quiet button-small" disabled={page >= result.pagination.totalPages} onClick={() => setPage((value) => value + 1)}>Next <ChevronRight size={16} /></button></div></div>}
    </section>
  </div>;
}
