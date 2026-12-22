import { afterEach, describe, expect, it, vi } from 'vitest';
import { countOf, formatDaysAgo } from './format.js';

describe('formatDaysAgo', () => {
  afterEach(() => vi.unstubAllEnvs());

  it.each([
    [new Date(2026, 11, 23, 0, 5), 'today'],
    [new Date(2026, 11, 22, 23, 55), 'yesterday'],
    [new Date(2026, 11, 26), 'in 3 days'],
    [new Date(2026, 11, 10), '13 days ago'],
    [new Date(2026, 11, 2), '3 weeks ago'],
    [new Date(2026, 8, 23), '3 months ago'],
    [new Date(2024, 11, 23), '2 years ago'],
  ])('counts calendar days, not hours: %s is %s', (day, words) => {
    expect(formatDaysAgo(day, new Date(2026, 11, 23, 9, 0))).toBe(words);
  });

  it('is not off by one across a change to summer time', () => {
    vi.stubEnv('TZ', 'Europe/Berlin');
    expect(formatDaysAgo(new Date(2026, 2, 28), new Date(2026, 2, 30))).toBe('2 days ago');
  });

  it('stays empty without a valid date', () => {
    expect(formatDaysAgo(null)).toBe('');
    expect(formatDaysAgo('not a date')).toBe('');
  });
});

it('countOf uses the singular only for one', () => {
  expect([0, 1, 2].map((count) => countOf(count, 'application'))).toEqual(['0 applications', '1 application', '2 applications']);
});
