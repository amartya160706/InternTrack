import { CircleAlert, CircleCheck, X } from 'lucide-react';
import IconButton from './IconButton.jsx';

/** Feedback after an action. `tone` is "error", which interrupts a screen reader, or "success", which waits for a pause. */
export default function Alert({ tone, className = '', action, onDismiss, children }) {
  const failed = tone === 'error';
  const Icon = failed ? CircleAlert : CircleCheck;
  return (
    <div className={`alert alert-${tone} ${className}`.trim()} role={failed ? 'alert' : 'status'}>
      <Icon size={18} aria-hidden="true" />
      <div className="alert-body">{children}</div>
      {action}
      {onDismiss && <IconButton label="Dismiss notification" onClick={onDismiss}><X size={16} /></IconButton>}
    </div>
  );
}
