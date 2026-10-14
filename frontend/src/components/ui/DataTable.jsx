import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { EmptyState, ErrorState, Skeleton } from './Feedback';
import { Pagination } from './Pagination';

/**
 * columns: [{ key, header, render?(row), className?, sortKey?, align? }]
 * sort: current sort string ("field" or "-field"); onSort(newSort)
 */
export function DataTable({ columns, rows, query, rowKey = '_id', sort, onSort, meta, onPage, empty = {}, onRowClick, stack = true, caption }) {
  const loading = query?.isLoading;
  const header = (
    <thead>
      <tr>
        {columns.map((c) => {
          if (!c.sortKey || !onSort) return <th key={c.key} className={c.align === 'right' ? 'num' : ''} scope="col">{c.header}</th>;
          const active = sort === c.sortKey || sort === `-${c.sortKey}`;
          const desc = sort === `-${c.sortKey}`;
          const Icon = !active ? ArrowUpDown : desc ? ArrowDown : ArrowUp;
          return (
            <th key={c.key} className={`sortable ${c.align === 'right' ? 'num' : ''}`} scope="col" aria-sort={active ? (desc ? 'descending' : 'ascending') : 'none'}>
              <button type="button" onClick={() => onSort(active && !desc ? `-${c.sortKey}` : c.sortKey)}>
                {c.header} <Icon size={13} aria-hidden />
              </button>
            </th>
          );
        })}
      </tr>
    </thead>
  );

  if (query?.isError) return <ErrorState error={query.error} onRetry={query.refetch} />;

  return (
    <>
      <div className="table-wrap">
        <table className={`table ${stack ? 'table--stack' : ''}`}>
          {caption && <caption className="visually-hidden">{caption}</caption>}
          {header}
          <tbody>
            {loading &&
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={i}>
                  {columns.map((c) => (
                    <td key={c.key}><Skeleton height={14} width={`${50 + ((i * 7 + c.key.length * 5) % 45)}%`} /></td>
                  ))}
                </tr>
              ))}
            {!loading &&
              rows?.map((row) => (
                <tr
                  key={row[rowKey]}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  style={onRowClick ? { cursor: 'pointer' } : undefined}
                >
                  {columns.map((c) => (
                    <td key={c.key} data-label={typeof c.header === 'string' ? c.header : ''} className={[c.align === 'right' && 'num', c.className].filter(Boolean).join(' ')}>
                      {c.render ? c.render(row) : (row[c.key] ?? '—')}
                    </td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      {!loading && rows?.length === 0 && <EmptyState {...empty} />}
      {meta && onPage && <Pagination meta={meta} onPage={onPage} />}
    </>
  );
}
