import { useState } from 'react';
import { Link } from 'react-router-dom';

/**
 * Icon-only button, or link when `to` is set. `label` is the accessible name; `tooltip` is the short text shown
 * on hover and keyboard focus. Escape hides the tooltip without moving focus.
 */
export default function IconButton({ label, tooltip, danger = false, to, children, ...props }) {
  const [dismissed, setDismissed] = useState(false);
  const shared = {
    className: `icon-button${danger ? ' icon-button-danger' : ''}`,
    'aria-label': label,
    'data-tooltip-dismissed': dismissed || undefined,
    onKeyDown: (event) => { if (event.key === 'Escape') setDismissed(true); },
    onBlur: () => setDismissed(false),
    onMouseLeave: () => setDismissed(false),
    ...props,
  };
  const content = <>{children}{tooltip && <span className="tooltip" aria-hidden="true">{tooltip}</span>}</>;
  return to ? <Link to={to} {...shared}>{content}</Link> : <button type="button" {...shared}>{content}</button>;
}
