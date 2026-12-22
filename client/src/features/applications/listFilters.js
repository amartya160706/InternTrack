import { APPLICATION_STATUSES } from '../../lib/constants.js';

/** Sort fields the API offers: the direction people expect first, and words for both directions. */
export const SORT_FIELDS = {
  applicationDate: { label: 'Date applied', firstOrder: 'desc', asc: 'Oldest first', desc: 'Newest first' },
  companyName: { label: 'Company', firstOrder: 'asc', asc: 'A to Z', desc: 'Z to A' },
  updatedAt: { label: 'Last updated', firstOrder: 'desc', asc: 'Oldest first', desc: 'Newest first' },
};

const DEFAULT_SORT = 'applicationDate';

/** Search, filter, sorting and page from the address. Anything unknown falls back to its default. */
export function readListFilters(params) {
  const status = params.get('status');
  const sortBy = Object.hasOwn(SORT_FIELDS, params.get('sortBy')) ? params.get('sortBy') : DEFAULT_SORT;
  const order = params.get('order');
  const page = Number(params.get('page'));
  return {
    search: params.get('search') ?? '',
    status: APPLICATION_STATUSES.includes(status) ? status : '',
    sortBy,
    order: order === 'asc' || order === 'desc' ? order : SORT_FIELDS[sortBy].firstOrder,
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

/** The address for a set of filters. Defaults are left out, so the plain list keeps a plain address. */
export function toListParams({ search, status, sortBy, order, page }) {
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (status) params.set('status', status);
  if (sortBy !== DEFAULT_SORT) params.set('sortBy', sortBy);
  if (order !== SORT_FIELDS[sortBy].firstOrder) params.set('order', order);
  if (page > 1) params.set('page', page);
  return params;
}

/** The change that sorts by `field`: a new field starts in its usual direction, the current one turns around. */
export function sortChange(filters, field) {
  if (filters.sortBy !== field) return { sortBy: field, order: SORT_FIELDS[field].firstOrder };
  return { order: filters.order === 'desc' ? 'asc' : 'desc' };
}
