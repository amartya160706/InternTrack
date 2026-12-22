export function formatDate(value, options = { year: 'numeric', month: 'short', day: 'numeric' }) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? '—' : new Intl.DateTimeFormat(undefined, options).format(date);
}

/** An application date is a calendar day stored as midnight UTC. This is the same day in the reader's time zone. */
export function applicationDay(value) {
  const dateValue = applicationDateInputValue(value);
  if (!dateValue) return null;
  const [year, month, day] = dateValue.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function formatApplicationDate(value, options) {
  return formatDate(applicationDay(value), options);
}

/** How long ago a day was, in words: "today", "yesterday", "8 days ago", "3 weeks ago", "2 months ago". */
export function formatDaysAgo(value, now = new Date()) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return '';
  const midnight = (day) => new Date(day.getFullYear(), day.getMonth(), day.getDate()).valueOf();
  // Rounding absorbs the hour that a change to or from summer time adds or removes.
  const days = Math.round((midnight(date) - midnight(now)) / 86_400_000);
  const words = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  if (Math.abs(days) < 14) return words.format(days, 'day');
  if (Math.abs(days) < 60) return words.format(Math.round(days / 7), 'week');
  if (Math.abs(days) < 365) return words.format(Math.round(days / 30.4), 'month');
  return words.format(Math.round(days / 365), 'year');
}

/** "1 application", "13 applications". */
export function countOf(count, noun) {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

export function applicationDateInputValue(value) {
  if (!value) return '';
  if (typeof value === 'string') {
    const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
  }
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? '' : date.toISOString().slice(0, 10);
}

export function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'IT';
}

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return error.response?.data?.error?.message || error.response?.data?.message || error.message || fallback;
}
