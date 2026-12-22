import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, LogOut } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import Avatar from '../common/Avatar.jsx';
import { formatDate } from '../../lib/format.js';

/**
 * Account button in the top bar. It opens a small panel with the person's details and "Log out".
 * Keyboard: Enter, Space or Down opens it, Escape closes it and returns to the button, and leaving it closes it.
 */
export default function UserMenu({ user, onSignOut }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const logoutRef = useRef(null);
  const moveIntoPanel = useRef(false);
  const panelId = useId();
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    if (moveIntoPanel.current) logoutRef.current?.focus();
    moveIntoPanel.current = false;
    const closeFromOutside = (event) => { if (!rootRef.current?.contains(event.target)) setOpen(false); };
    document.addEventListener('pointerdown', closeFromOutside);
    return () => document.removeEventListener('pointerdown', closeFromOutside);
  }, [open]);

  function onKeyDown(event) {
    if (event.key === 'Escape' && open) {
      setOpen(false);
      triggerRef.current?.focus();
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (open) logoutRef.current?.focus();
      else { moveIntoPanel.current = true; setOpen(true); }
    }
  }

  function onBlur(event) {
    if (event.relatedTarget && !rootRef.current?.contains(event.relatedTarget)) setOpen(false);
  }

  return (
    <div className="user-menu" ref={rootRef} onKeyDown={onKeyDown} onBlur={onBlur}>
      <button ref={triggerRef} className="user-menu-button" type="button" aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={() => setOpen((current) => !current)}>
        <Avatar name={user.name} />
        <span className="sr-only">Account: {user.name}</span>
        <span className="user-menu-name" aria-hidden="true">{user.name}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div className="user-menu-panel" id={panelId}>
          <div className="user-menu-profile">
            <strong>{user.name}</strong>
            <span>{user.email}</span>
            {user.createdAt && <span>Member since {formatDate(user.createdAt, { month: 'long', year: 'numeric' })}</span>}
          </div>
          <button ref={logoutRef} className="user-menu-item" type="button" onClick={onSignOut}><LogOut size={16} aria-hidden="true" />Log out</button>
        </div>
      )}
    </div>
  );
}
