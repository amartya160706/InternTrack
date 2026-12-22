import { describe, expect, it } from 'vitest';
import { readListFilters, sortChange, toListParams } from './listFilters.js';

const read = (query) => readListFilters(new URLSearchParams(query));
const defaults = { search: '', status: '', sortBy: 'applicationDate', order: 'desc', page: 1 };

describe('list filters in the address', () => {
  it('reads them, and starts from the newest applications when there are none', () => {
    expect(read('')).toEqual(defaults);
    expect(read('search=labs&status=Interview&sortBy=companyName&order=desc&page=2'))
      .toEqual({ search: 'labs', status: 'Interview', sortBy: 'companyName', order: 'desc', page: 2 });
  });

  it.each(['status=Hired', 'sortBy=password', 'sortBy=toString', 'order=sideways', 'page=0', 'page=-1', 'page=1.5', 'page=abc'])('ignores the unknown value in ?%s', (query) => {
    expect(read(query)).toEqual(defaults);
  });

  it('writes only what differs from the default, so the plain list keeps a plain address', () => {
    expect(toListParams(defaults).toString()).toBe('');
    expect(toListParams({ ...defaults, sortBy: 'companyName', order: 'asc' }).toString()).toBe('sortBy=companyName');
    const filters = { search: 'a & b', status: 'Offered', sortBy: 'updatedAt', order: 'asc', page: 3 };
    expect(readListFilters(toListParams(filters))).toEqual(filters);
  });

  it('sorts a new field in its usual direction and turns the current one around', () => {
    expect(sortChange(defaults, 'companyName')).toEqual({ sortBy: 'companyName', order: 'asc' });
    expect(sortChange(defaults, 'applicationDate')).toEqual({ order: 'asc' });
    expect(sortChange({ ...defaults, order: 'asc' }, 'applicationDate')).toEqual({ order: 'desc' });
  });
});
