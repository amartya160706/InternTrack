import { describe as group, expect, it } from 'vitest';
import { describe, summarize } from './summary.js';

const stats = (statusCounts) => ({ totalApplications: Object.values(statusCounts).reduce((sum, count) => sum + count, 0), statusCounts });

group('dashboard summary', () => {
  it('works out the key figures from the counts of the API', () => {
    expect(summarize(stats({ Applied: 4, Assessment: 3, Interview: 2, Offered: 1, Rejected: 3 })))
      .toEqual({ total: 13, inProgress: 9, heardBack: 9, heardBackShare: 69, offers: 1 });
  });

  it('gives no share when there is nothing to divide by', () => {
    expect(summarize({})).toEqual({ total: 0, inProgress: 0, heardBack: 0, heardBackShare: null, offers: 0 });
  });

  it.each([
    [{}, 'Nothing tracked yet. Add your first application and this page fills in as you go.'],
    [{ Applied: 1 }, 'You’re tracking 1 application. 1 is in progress.'],
    [{ Interview: 2, Offered: 2 }, 'You’re tracking 4 applications. 2 are in progress and 2 have an offer.'],
    [{ Offered: 1, Rejected: 1 }, 'You’re tracking 2 applications. None are in progress and 1 has an offer.'],
    [{ Rejected: 1 }, 'You’re tracking 1 application. None are in progress.'],
  ])('puts %j in one sentence', (counts, sentence) => {
    expect(describe(summarize(stats(counts)))).toBe(sentence);
  });
});
