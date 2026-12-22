import { CircleAlert } from 'lucide-react';

/**
 * Label, control, hint and error message of one form field, connected for assistive technology.
 * `children` receives the props that belong on the control. While there is an error it replaces the hint.
 * `marked` shows the asterisk; forms in which every field is required leave it out.
 */
export default function FormField({ id, label, required = false, marked = false, hint, error, className = '', children }) {
  const messageId = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={`field ${className}`.trim()}>
      <label className="field-label" htmlFor={id}>{label}{marked && <> <span className="field-required" aria-hidden="true">*</span></>}</label>
      {children({ id, required, 'aria-invalid': Boolean(error), 'aria-describedby': messageId })}
      {error
        ? <p className="field-error" id={messageId}><CircleAlert size={16} aria-hidden="true" />{error}</p>
        : hint && <p className="field-hint" id={messageId}>{hint}</p>}
    </div>
  );
}
