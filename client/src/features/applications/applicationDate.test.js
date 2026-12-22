import { describe, expect, it } from 'vitest';
import { applicationToFormValues, todayInputValue } from './applicationValidation.js';
import { formatApplicationDate } from '../../lib/format.js';

describe('application date handling', () => {
  it('preserves the stored calendar date when filling an edit form', () => {
    expect(applicationToFormValues({ applicationDate: '2026-04-02T00:00:00.000Z' }).applicationDate).toBe('2026-04-02');
  });

  it('formats date-only values using the same local calendar day', () => {
    const expected = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
      .format(new Date(2026, 3, 2));
    expect(formatApplicationDate('2026-04-02T00:00:00.000Z')).toBe(expected);
  });

  it('uses the local calendar date for a new application', () => {
    const now = new Date();
    const expected = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    expect(todayInputValue()).toBe(expected);
  });
});
