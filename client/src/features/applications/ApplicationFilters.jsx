import { ArrowDown, ArrowUp, Search, SlidersHorizontal, X } from 'lucide-react';
import { APPLICATION_STATUSES } from '../../lib/constants.js';

export default function ApplicationFilters({ search, status, sortBy, order, onSearch, onStatus, onSort, onOrder, onClear }) {
  const active = Boolean(search || status || sortBy !== 'applicationDate' || order !== 'desc');
  return (
    <section className="filter-panel" aria-label="Application filters">
      <label className="search-control"><Search size={17} /><span className="sr-only">Search company or role</span><input value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Search company or role…" /></label>
      <label className="select-control"><span className="sr-only">Filter by status</span><select value={status} onChange={(event) => onStatus(event.target.value)}><option value="">All statuses</option>{APPLICATION_STATUSES.map((item) => <option key={item}>{item}</option>)}</select></label>
      <label className="select-control sort-select"><SlidersHorizontal size={15} /><span className="sr-only">Sort applications</span><select value={sortBy} onChange={(event) => onSort(event.target.value)}><option value="applicationDate">Application date</option><option value="companyName">Company name</option><option value="updatedAt">Recently updated</option></select></label>
      <button className="button button-quiet order-button" type="button" onClick={onOrder} aria-label={order === 'desc' ? 'Descending, switch to ascending' : 'Ascending, switch to descending'} title={order === 'desc' ? 'Switch to ascending order' : 'Switch to descending order'}>{order === 'desc' ? <ArrowDown size={16} /> : <ArrowUp size={16} />}<span>{order === 'desc' ? 'Descending' : 'Ascending'}</span></button>
      {active && <button className="filter-clear" type="button" onClick={onClear}><X size={15} /> Clear</button>}
    </section>
  );
}
