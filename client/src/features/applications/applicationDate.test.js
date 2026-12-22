import { afterEach, describe, expect, it, vi } from 'vitest';
import { applicationToFormValues, todayInputValue } from './applicationValidation.js';
import { formatApplicationDate } from '../../lib/format.js';

describe('application date handling', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('preserves the stored calendar date when filling an edit form', () => {
    expect(applicationToFormValues({ applicationDate: '2026-04-02T00:00:00.000Z' }).applicationDate).toBe('2026-04-02');
  });

  it.each([
    ['America/Los_Angeles', 420], ['UTC', 0], ['Asia/Kolkata', -330], ['Pacific/Auckland', -780],
  ])('formats date-only values as the same calendar day in %s', (timeZone, offsetMinutes) => {
    vi.stubEnv('TZ', timeZone);
    expect(new Date('2026-04-02T00:00:00.000Z').getTimezoneOffset()).toBe(offsetMinutes); // proves the time zone is active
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
