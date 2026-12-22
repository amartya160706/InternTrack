import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import IconButton from '../common/IconButton.jsx';

/** Same width as the tablet breakpoint in styles/tokens.css: above it the sidebar is always visible. */
const SIDEBAR_VISIBLE = '(min-width: 64.0625rem)';

/**
 * Slide-in navigation for small screens. Focus moves in when it opens and back to the menu button when it closes.
 * While closed it is inert, so keyboards and screen readers do not find a hidden copy of the menu.
 */
export default function NavigationDrawer({ open, onClose, children }) {
  const drawerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const opener = document.activeElement;
    drawerRef.current?.querySelector('button')?.focus({ preventScroll: true });
    const onKeyDown = (event) => { if (event.key === 'Escape') onClose(); };
    // Turning a tablet can bring the sidebar back while the drawer is open.
    const wideScreen = window.matchMedia?.(SIDEBAR_VISIBLE);
    const onWiden = (event) => { if (event.matches) onClose(); };
    document.addEventListener('keydown', onKeyDown);
    wideScreen?.addEventListener('change', onWiden);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      wideScreen?.removeEventListener('change', onWiden);
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, [open, onClose]);

  return (
    <>
      {open && <div className="drawer-backdrop" onClick={onClose} aria-hidden="true" />}
      <div ref={drawerRef} className="mobile-drawer" id="mobile-navigation" role="dialog" aria-modal="true" aria-label="Navigation" aria-hidden={!open} {...(open ? {} : { inert: '' })}>
        <div className="drawer-close"><IconButton label="Close navigation" onClick={onClose}><X size={20} /></IconButton></div>
        {children}
      </div>
    </>
  );
}
