export function formatDate(value, options = { year: 'numeric', month: 'short', day: 'numeric' }) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? '—' : new Intl.DateTimeFormat(undefined, options).format(date);
}

export function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'IT';
}

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return error.response?.data?.error?.message || error.response?.data?.message || error.message || fallback;
}
