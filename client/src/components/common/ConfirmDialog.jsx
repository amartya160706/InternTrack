import { useEffect, useRef } from 'react';
import Alert from './Alert.jsx';

/**
 * Modal confirmation. Focus starts on the safe choice (Cancel), Tab stays inside the dialog,
 * Escape cancels, and focus returns to the button that opened it. A failure is shown inside the
 * dialog, where the user is looking, and the action can be tried again.
 */
export default function ConfirmDialog({ title, message, confirmLabel, busyLabel, error = '', busy = false, onConfirm, onCancel }) {
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  // The latest values are read through refs so the key listener below is attached only once.
  const latest = useRef({ busy, onCancel });
  latest.current = { busy, onCancel };

  useEffect(() => {
    const opener = document.activeElement;
    cancelRef.current?.focus();

    function onKeyDown(event) {
      if (event.key === 'Escape' && !latest.current.busy) {
        event.preventDefault();
        latest.current.onCancel();
      }
      if (event.key === 'Tab') {
        const buttons = dialogRef.current?.querySelectorAll('button:not([disabled])');
        if (!buttons?.length) return;
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    }

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);

  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onCancel(); }}>
      <section ref={dialogRef} className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-message">
        <h2 id="confirm-title">{title}</h2>
        <p className="dialog-message" id="confirm-message">{message}</p>
        {error && <Alert tone="error">{error}</Alert>}
        <div className="dialog-actions">
          <button ref={cancelRef} className="button button-secondary" type="button" onClick={onCancel} disabled={busy}>Cancel</button>
          <button className="button button-danger" type="button" onClick={onConfirm} disabled={busy}>{busy ? <><span className="spinner" aria-hidden="true" />{busyLabel}</> : confirmLabel}</button>
        </div>
      </section>
    </div>
  );
}
