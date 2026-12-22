import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BriefcaseBusiness, ClipboardList, LayoutDashboard, LogOut, Menu, Plus, X } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext.jsx';
import { initials } from '../../lib/format.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';

const navigation = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/applications', label: 'Applications', icon: ClipboardList },
];

function routeTitle(pathname) {
  if (pathname.endsWith('/new')) return 'Add application';
  if (pathname.endsWith('/edit')) return 'Edit application';
  if (pathname === '/applications') return 'Applications';
  if (pathname.startsWith('/applications/')) return 'Application details';
  return 'Dashboard';
}

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const pageTitle = routeTitle(location.pathname);
  useDocumentTitle(pageTitle);

  // Escape closes the mobile drawer, like any other overlay.
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKeyDown = (event) => { if (event.key === 'Escape') setMobileOpen(false); };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  function signOut() {
    logout();
    navigate('/login', { replace: true });
  }

  const sidebar = (
    <aside className="sidebar" aria-label="Main navigation">
      <div className="sidebar-brand"><span className="brand-mark"><BriefcaseBusiness size={19} /></span><span>InternTrack</span></div>
      <p className="sidebar-caption">WORKSPACE</p>
      <nav className="side-nav">
        {navigation.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} onClick={() => setMobileOpen(false)} className={({ isActive }) => `side-link${isActive ? ' active' : ''}`}><Icon size={18} /><span>{label}</span></NavLink>)}
      </nav>
      <div className="sidebar-bottom">
        <NavLink to="/applications/new" className="sidebar-add" onClick={() => setMobileOpen(false)}><Plus size={17} /> Add application</NavLink>
        <div className="sidebar-profile"><div className="avatar avatar-dark">{initials(user?.name)}</div><div className="profile-copy"><strong>{user?.name || 'Student'}</strong><span>{user?.email || 'InternTrack account'}</span></div><button className="icon-button logout-button" type="button" onClick={signOut} aria-label="Log out" title="Log out"><LogOut size={17} /></button></div>
      </div>
    </aside>
  );

  return (
    <div className="app-frame">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <div className="desktop-sidebar">{sidebar}</div>
      <header className="mobile-topbar">
        <button type="button" className="icon-button mobile-menu-button" aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'} onClick={() => setMobileOpen((open) => !open)}>{mobileOpen ? <X size={20} /> : <Menu size={20} />}</button>
        <div className="mobile-brand"><span className="brand-mark"><BriefcaseBusiness size={17} /></span>InternTrack</div>
        <div className="avatar avatar-light">{initials(user?.name)}</div>
      </header>
      {mobileOpen && <div className="mobile-overlay" onClick={() => setMobileOpen(false)} aria-hidden="true" />}
      <div className={`mobile-drawer${mobileOpen ? ' open' : ''}`} aria-hidden={!mobileOpen} {...(mobileOpen ? {} : { inert: '' })}>{sidebar}</div>
      <main className="main-panel" id="main-content" tabIndex={-1}>
        <header className="content-topbar"><div><p className="breadcrumb">YOUR WORKSPACE</p><h1>{pageTitle}</h1></div></header>
        <Outlet />
      </main>
    </div>
  );
}
