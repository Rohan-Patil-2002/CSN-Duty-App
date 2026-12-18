import { ChevronLeft, ChevronRight } from 'lucide-react';
import { usePagination } from '../../hooks/usePagination';
import Button from './Button';
import EmptyState from './EmptyState';
import Loader from './Loader';
import './common.css';

export default function DataTable({
  columns = [],
  data = [],
  loading = false,
  rowKey = 'id',
  pageSize = 10,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or filter criteria.',
}) {
  const {
    currentPage,
    totalItems,
    totalPages,
    paginatedItems,
    goToPage,
    pageSize: activePageSize,
    changePageSize,
  } = usePagination(data, pageSize);

  if (loading) {
    return (
      <div className="card">
        <Loader fullPage text="Loading records..." />
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="card">
        <EmptyState title={emptyTitle} description={emptyDescription} />
      </div>
    );
  }

  const startIdx = (currentPage - 1) * activePageSize + 1;
  const endIdx = Math.min(currentPage * activePageSize, totalItems);

  return (
    <div className="card" style={{ overflow: 'hidden' }}>
      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key || col.header} style={col.headerStyle}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginatedItems.map((row, idx) => {
              const key = typeof rowKey === 'function' ? rowKey(row, idx) : row[rowKey] ?? idx;
              return (
                <tr key={key}>
                  {columns.map((col) => (
                    <td key={col.key || col.header} style={col.cellStyle}>
                      {col.render ? col.render(row, idx) : row[col.key] ?? '—'}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="ui-pagination">
        <div>
          Showing <strong>{startIdx}</strong>–<strong>{endIdx}</strong> of <strong>{totalItems}</strong>
        </div>

        <div className="ui-pagination-controls">
          <select
            className="form-control"
            style={{ width: 'auto', padding: '5px 8px', fontSize: '12.5px' }}
            value={activePageSize}
            onChange={(e) => changePageSize(Number(e.target.value))}
            aria-label="Rows per page"
          >
            {[10, 25, 50].map((size) => (
              <option key={size} value={size}>
                {size} / page
              </option>
            ))}
          </select>

          <Button
            variant="secondary"
            size="sm"
            disabled={currentPage <= 1}
            onClick={() => goToPage(currentPage - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft size={15} />
          </Button>
          <span style={{ fontSize: '12.5px', padding: '0 4px' }}>
            Page {currentPage} of {totalPages}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={currentPage >= totalPages}
            onClick={() => goToPage(currentPage + 1)}
            aria-label="Next page"
          >
            <ChevronRight size={15} />
          </Button>
        </div>
      </div>
    </div>
  );
}
