import { Link, matchPath, useLocation } from 'react-router-dom';
import useListPath from '../../hooks/useListPath.js';

/** The steps from the dashboard to the open page. The last one is the page itself. */
function trailTo(pathname, listPath) {
  const dashboard = { label: 'Dashboard', to: '/dashboard' };
  const applications = { label: 'Applications', to: listPath };
  if (pathname === '/dashboard') return [dashboard];
  if (pathname === '/applications') return [dashboard, applications];
  if (pathname === '/applications/new') return [dashboard, applications, { label: 'Add application' }];
  const edited = matchPath('/applications/:id/edit', pathname);
  if (edited) return [dashboard, applications, { label: 'Application details', to: `/applications/${edited.params.id}`, keepList: true }, { label: 'Edit' }];
  if (matchPath('/applications/:id', pathname)) return [dashboard, applications, { label: 'Application details' }];
  return [dashboard, { label: 'Page not found' }];
}

export default function Breadcrumbs() {
  const { pathname } = useLocation();
  const listPath = useListPath();
  const trail = trailTo(pathname, listPath);
  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      <ol>
        {trail.map(({ label, to, keepList }, index) => (
          <li key={label}>
            {index === trail.length - 1
              ? <span aria-current="page">{label}</span>
              : <Link to={to} state={keepList ? { list: listPath } : undefined}>{label}</Link>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
