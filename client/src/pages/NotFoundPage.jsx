import { Link } from 'react-router-dom';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <main className="page-content">
      <section className="surface-card empty-state">
        <h1>Page not found</h1>
        <p>That page may have moved or no longer exists.</p>
        <Link className="button button-primary" to="/dashboard">Go to your dashboard</Link>
      </section>
    </main>
  );
}
