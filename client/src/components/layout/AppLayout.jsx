import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Menu } from 'lucide-react';
import { Outlet, useLocation, useNavigationType } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext.jsx';
import Brand from '../common/Brand.jsx';
import ErrorBoundary from '../common/ErrorBoundary.jsx';
import IconButton from '../common/IconButton.jsx';
import LoadingState from '../common/LoadingState.jsx';
import Breadcrumbs from './Breadcrumbs.jsx';
import NavigationDrawer from './NavigationDrawer.jsx';
import Sidebar from './Sidebar.jsx';
import UserMenu from './UserMenu.jsx';

/** Frame around every signed-in page. `children` replaces the routed page, which the not-found page uses. */
export default function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const mainRef = useRef(null);
  const shownPath = useRef(pathname);

  // On a new page, start at the top and put keyboard and screen reader users at its content.
  // Back and Forward are left alone: useScrollMemory returns to the earlier position.
  useEffect(() => {
    if (shownPath.current === pathname) return;
    shownPath.current = pathname;
    if (navigationType !== 'POP') window.scrollTo(0, 0);
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname, navigationType]);

  // Moves focus without adding "#main-content" to the address, which would cost the history entry its state.
  function skipToContent(event) {
    event.preventDefault();
    mainRef.current?.focus();
  }

  const behindDrawer = drawerOpen ? { inert: '' } : {};
  return (
    <>
      <a className="skip-link" href="#main-content" onClick={skipToContent} {...behindDrawer}>Skip to main content</a>
      <div className="desktop-sidebar"><Sidebar user={user} onSignOut={logout} /></div>
      <NavigationDrawer open={drawerOpen} onClose={closeDrawer}><Sidebar user={user} onSignOut={logout} onNavigate={closeDrawer} /></NavigationDrawer>
      <div className="app-body" {...behindDrawer}>
        <header className="topbar">
          <Breadcrumbs />
          <div className="topbar-bar">
            <div className="topbar-compact">
              <IconButton label="Open navigation" aria-expanded={drawerOpen} aria-controls="mobile-navigation" onClick={() => setDrawerOpen(true)}><Menu size={20} /></IconButton>
              <Brand to="/dashboard" />
            </div>
            <UserMenu user={user} onSignOut={logout} />
          </div>
        </header>
        <main className="page" id="main-content" ref={mainRef} tabIndex={-1}>
          <Suspense fallback={<LoadingState label="Opening the page…" />}>
            <ErrorBoundary key={pathname}>{children ?? <Outlet />}</ErrorBoundary>
          </Suspense>
        </main>
      </div>
    </>
  );
}
