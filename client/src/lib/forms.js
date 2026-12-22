/** Marks a form field as invalid and points assistive technology at its <FieldError> message. */
export function fieldErrorProps(fieldId, error) {
  return { 'aria-invalid': Boolean(error), 'aria-describedby': error ? `${fieldId}-error` : undefined };
}
