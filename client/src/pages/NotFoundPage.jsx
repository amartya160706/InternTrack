import { Link, useLocation, useNavigate } from 'react-router-dom';
import EmptyState from '../components/common/EmptyState.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');
  const navigate = useNavigate();
  // The router gives the first page of a visit the key "default": then there is nothing in the app to go back to.
  const canGoBack = useLocation().key !== 'default';
  return (
    <section className="card">
      <EmptyState
        title="Page not found"
        level="h1"
        actions={<>
          <Link className="button button-primary" to="/dashboard">Go to your dashboard</Link>
          {canGoBack && <button className="button button-secondary" type="button" onClick={() => navigate(-1)}>Go back</button>}
        </>}
      >
        The address may be mistyped, or the page has moved.
      </EmptyState>
    </section>
  );
}
