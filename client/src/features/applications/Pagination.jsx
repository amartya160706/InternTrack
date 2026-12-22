import { ChevronLeft, ChevronRight } from 'lucide-react';

/** Which rows are on screen, and the way to the others. Absent while everything fits on one page. */
export default function Pagination({ pagination, onPage }) {
  const { currentPage: page, totalPages, totalRecords, limit } = pagination;
  if (totalPages <= 1) return null;
  return (
    <nav className="pagination" aria-label="Pages">
      <p>Showing {(page - 1) * limit + 1}–{Math.min(page * limit, totalRecords)} of {totalRecords}</p>
      <button className="button button-secondary button-small" type="button" disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft size={16} aria-hidden="true" />Previous</button>
      <span>Page {page} of {totalPages}</span>
      <button className="button button-secondary button-small" type="button" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>Next<ChevronRight size={16} aria-hidden="true" /></button>
    </nav>
  );
}
