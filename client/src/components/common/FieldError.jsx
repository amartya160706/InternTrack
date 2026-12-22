/** Error text for one form field. The id matches `fieldErrorProps`, so screen readers read the message with the field. */
export default function FieldError({ fieldId, children }) {
  return children ? <p className="field-error" id={`${fieldId}-error`}>{children}</p> : null;
}
