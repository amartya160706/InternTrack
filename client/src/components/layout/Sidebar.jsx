import { ClipboardList, LayoutDashboard, LogOut, Plus } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import Avatar from '../common/Avatar.jsx';
import Brand from '../common/Brand.jsx';

const LINKS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/applications', label: 'Applications', icon: ClipboardList },
  { to: '/applications/new', label: 'Add application', icon: Plus },
];

/** The link for the open page, or for the section it belongs to: the longest address that matches. */
function activeLink(pathname) {
  return LINKS.filter(({ to }) => pathname === to || pathname.startsWith(`${to}/`))
    .sort((a, b) => b.to.length - a.to.length)[0]?.to;
}

/** Main navigation. Shown as a fixed column on large screens and inside the drawer on small ones. */
export default function Sidebar({ user, onSignOut, onNavigate }) {
  const { pathname } = useLocation();
  const active = activeLink(pathname);
  return (
    <aside className="sidebar" aria-label="Sidebar">
      <Brand to="/dashboard" inverse onClick={onNavigate} />
      <nav aria-label="Main">
        <ul className="side-nav">
          {LINKS.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <Link className="side-link" to={to} onClick={onNavigate} aria-current={to === active ? (to === pathname ? 'page' : 'true') : undefined}>
                <Icon size={18} aria-hidden="true" />{label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="side-account">
        <div className="side-profile">
          <Avatar name={user.name} />
          <div className="profile-text"><strong>{user.name}</strong><span title={user.email}>{user.email}</span></div>
        </div>
        <button className="side-link" type="button" onClick={onSignOut}><LogOut size={18} aria-hidden="true" />Log out</button>
      </div>
    </aside>
  );
}
