import { ChevronLeft, ChevronRight } from 'lucide-react';

export function Pagination({ meta, onPage }) {
  if (!meta || meta.total === 0) return null;
  const { page, pages, total, limit } = meta;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  return (
    <nav className="pagination" aria-label="Pagination">
      <span className="tabular">Showing {from}–{to} of {total}</span>
      <div className="pagination__buttons">
        <button type="button" className="btn btn--outline btn--sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /> Prev</button>
        <span className="btn btn--ghost btn--sm tabular" aria-current="page">{page} / {pages}</span>
        <button type="button" className="btn btn--outline btn--sm" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page">Next <ChevronRight size={16} /></button>
      </div>
    </nav>
  );
}
