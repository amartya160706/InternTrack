import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Search, X } from 'lucide-react';
import IconButton from '../../components/common/IconButton.jsx';
import SelectInput from '../../components/common/SelectInput.jsx';
import { APPLICATION_STATUSES } from '../../lib/constants.js';
import { SORT_FIELDS, sortChange } from './listFilters.js';

const TYPING_PAUSE_MS = 250;

/** Search field that reports what was typed once typing pauses, so the API is not called for every letter. */
function SearchBox({ value, onChange }) {
  const [text, setText] = useState(value);
  const inputRef = useRef(null);
  const reported = useRef(value);

  // The address can also change from outside, through Back or "Clear filters". Then the field follows it.
  useEffect(() => {
    if (value === reported.current) return;
    reported.current = value;
    setText(value);
  }, [value]);

  useEffect(() => {
    const next = text.trim();
    if (next === reported.current) return undefined;
    const timer = window.setTimeout(() => { reported.current = next; onChange({ search: next }); }, TYPING_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [text, onChange]);

  function clear() {
    reported.current = '';
    setText('');
    onChange({ search: '' });
    inputRef.current?.focus();
  }

  return (
    <div className="input-shell search-box">
      <Search size={16} aria-hidden="true" />
      <input ref={inputRef} className="input input-with-action" type="search" aria-label="Search company or role" placeholder="Search company or role" maxLength={100} value={text} onChange={(event) => setText(event.target.value)} />
      {text && <IconButton label="Clear search" onClick={clear}><X size={16} /></IconButton>}
    </div>
  );
}

/** Search, status filter and sorting. Every change is reported through `onChange` as a partial set of filters. */
export default function ApplicationFilters({ filters, onChange }) {
  const { search, status, sortBy, order } = filters;
  const words = SORT_FIELDS[sortBy];
  const [current, other] = order === 'desc' ? [words.desc, words.asc] : [words.asc, words.desc];
  const OrderIcon = order === 'desc' ? ArrowDown : ArrowUp;

  return (
    <div className="filters" role="search" aria-label="Applications">
      <SearchBox value={search} onChange={onChange} />
      <label className="filter">
        <span>Status</span>
        <SelectInput aria-label="Filter by status" data-active={Boolean(status)} value={status} onChange={(event) => onChange({ status: event.target.value })}>
          <option value="">All statuses</option>
          {APPLICATION_STATUSES.map((item) => <option key={item}>{item}</option>)}
        </SelectInput>
      </label>
      <label className="filter">
        <span>Sort by</span>
        <SelectInput aria-label="Sort by" value={sortBy} onChange={(event) => onChange(sortChange(filters, event.target.value))}>
          {Object.entries(SORT_FIELDS).map(([field, { label }]) => <option key={field} value={field}>{label}</option>)}
        </SelectInput>
      </label>
      <button className="button button-secondary filter-order" type="button" onClick={() => onChange(sortChange(filters, sortBy))} aria-label={`${current}, switch to ${other}`}>
        <OrderIcon size={16} aria-hidden="true" />{current}
      </button>
    </div>
  );
}
