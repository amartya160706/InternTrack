import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import api from '../lib/api.js';
import { countOf, getErrorMessage } from '../lib/format.js';
import Alert from '../components/common/Alert.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import LoadingState from '../components/common/LoadingState.jsx';
import PageHeader from '../components/common/PageHeader.jsx';
import ApplicationFilters from '../features/applications/ApplicationFilters.jsx';
import ApplicationTable from '../features/applications/ApplicationTable.jsx';
import DeleteApplicationDialog from '../features/applications/DeleteApplicationDialog.jsx';
import Pagination from '../features/applications/Pagination.jsx';
import { readListFilters, sortChange, toListParams } from '../features/applications/listFilters.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useRouteNotice from '../hooks/useRouteNotice.js';
import useScrollMemory from '../hooks/useScrollMemory.js';

const PAGE_SIZE = 10;

function ListSkeleton() {
  return <div className="list-skeleton">{Array.from({ length: 6 }, (_, index) => <span key={index} className="skeleton" />)}</div>;
}

export default function ApplicationsPage() {
  useDocumentTitle('Applications');
  const { pathname, search: address } = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = readListFilters(searchParams);
  const { search, status, sortBy, order, page } = filters;
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [notice, setNotice] = useRouteNotice();
  useScrollMemory(Boolean(result));

  // The filters live in the address, so Back, reload and a copied link all show the same list.
  // Every change starts again at page 1, unless it is a change of page.
  const changeFilters = useCallback((changes, { replace = true } = {}) => {
    setSearchParams((params) => toListParams({ ...readListFilters(params), page: 1, ...changes }), { replace });
  }, [setSearchParams]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    api.get('/applications', {
      params: { search: search || undefined, status: status || undefined, sortBy, order, page, limit: PAGE_SIZE },
      signal: controller.signal,
    })
      .then(({ data }) => {
        const { totalPages } = data.pagination;
        // An old link can point past the last page. Show the last page instead of an empty one.
        if (totalPages > 0 && page > totalPages) changeFilters({ page: totalPages });
        else setResult({ ...data, filtered: Boolean(search || status) });
      })
      .catch((requestError) => { if (requestError.code !== 'ERR_CANCELED') setError(getErrorMessage(requestError, 'Could not load applications.')); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [search, status, sortBy, order, page, attempt, changeFilters]);

  function afterDelete(application) {
    setPendingDelete(null);
    setNotice(`${application.companyName} application deleted.`);
    // Deleting the only row on a later page would leave an empty page, so step back instead.
    if (result.applications.length === 1 && page > 1) changeFilters({ page: page - 1 });
    else setAttempt((value) => value + 1);
  }

  const changed = toListParams({ ...filters, page: 1 }).toString() !== '';
  const hasRows = Boolean(result?.applications.length);
  // Without a single application there is nothing to search, filter or sort yet.
  const nothingYet = Boolean(result) && !error && !hasRows && !result.filtered;
  const clearFilters = () => setSearchParams({}, { replace: true });

  const summary = loading || !result ? 'Updating your list…' : `${countOf(result.pagination.totalRecords, 'application')} found`;

  let content;
  if (error) {
    content = <div className="list-message"><Alert tone="error" action={<button className="button button-secondary button-small" type="button" onClick={() => setAttempt((value) => value + 1)}>Try again</button>}>{error}</Alert></div>;
  } else if (!result) {
    content = <LoadingState label="Loading applications…" skeleton={<ListSkeleton />} />;
  } else if (hasRows) {
    content = <>
      <ApplicationTable applications={result.applications} filters={filters} listPath={`${pathname}${address}`} onSort={(field) => changeFilters(sortChange(filters, field))} onDelete={setPendingDelete} />
      <Pagination pagination={result.pagination} onPage={(next) => changeFilters({ page: next }, { replace: false })} />
    </>;
  } else if (!nothingYet) {
    content = <EmptyState title="No matching applications" actions={<button className="button button-secondary" type="button" onClick={clearFilters}>Clear filters</button>}>Nothing fits this search and status. Try fewer letters or another status.</EmptyState>;
  } else {
    content = <EmptyState title="Your list is ready" actions={<Link className="button button-primary" to="/applications/new"><Plus size={18} aria-hidden="true" />Add an application</Link>}>Add the first role you applied for. You can update its status as you hear back.</EmptyState>;
  }

  return (
    <>
      <PageHeader title="Applications" description="Every role you’ve applied for, with where it stands now.">
        <Link className="button button-primary" to="/applications/new"><Plus size={18} aria-hidden="true" />Add application</Link>
      </PageHeader>
      {notice && <Alert tone="success" className="page-alert" onDismiss={() => setNotice('')}>{notice}</Alert>}
      <section className="card application-list" aria-label="Application list" aria-busy={loading}>
        {!nothingYet && <>
          <ApplicationFilters filters={filters} onChange={changeFilters} />
          <div className="list-summary">
            <p aria-live="polite">{error ? '' : summary}</p>
            {changed && hasRows && <button className="link" type="button" onClick={clearFilters}>Clear filters</button>}
          </div>
        </>}
        <div className="list-content" data-refreshing={loading && Boolean(result)}>{content}</div>
      </section>
      {pendingDelete && <DeleteApplicationDialog application={pendingDelete} onCancel={() => setPendingDelete(null)} onDeleted={afterDelete} />}
    </>
  );
}
