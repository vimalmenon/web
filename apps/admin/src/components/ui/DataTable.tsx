import { useMemo, useState } from 'react';

export interface Column<T> {
  key: string;
  header: string;
  render?: (row: T) => React.ReactNode;
  /** Extra classes for the cell, e.g. `w-32` or `text-right`. */
  className?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  loading?: boolean;
  error?: string | null;
  emptyLabel?: string;
  onRowClick?: (row: T) => void;
  initialPageSize?: number;
  pageSizeOptions?: number[];
}

/**
 * The table that replaces MUI's DataGrid.
 *
 * The grid was being used for rows, columns and paging only — no sorting, no
 * filtering, no column resize — so this is deliberately a plain semantic `table`
 * with client-side paging. That keeps the accessibility tree honest (a real
 * `<th scope="col">` per column), removes 400 KiB of grid runtime, and behaves
 * the same way on a phone: the wrapper scrolls sideways instead of squashing
 * cells to unreadable widths.
 */
export default function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  error = null,
  emptyLabel = 'Nothing here yet.',
  onRowClick,
  initialPageSize = 20,
  pageSizeOptions = [10, 20, 50],
}: DataTableProps<T>) {
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const visible = useMemo(
    () => rows.slice(safePage * pageSize, safePage * pageSize + pageSize),
    [rows, safePage, pageSize]
  );

  if (error) {
    return (
      <p
        role="alert"
        className="rounded-card border border-danger/30 bg-danger/5 p-4 text-sm text-danger"
      >
        {error}
      </p>
    );
  }

  if (loading && rows.length === 0) {
    return (
      <div className="space-y-2" aria-busy="true" aria-live="polite">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="h-9 animate-pulse rounded bg-surface-muted/70" />
        ))}
        <span className="sr-only">Loading</span>
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <p className="rounded-card border border-dashed border-border bg-surface p-8 text-center text-sm text-muted">
        {emptyLabel}
      </p>
    );
  }

  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface">
      <div className="overflow-x-auto">
        <table className="w-full table-fixed border-collapse text-sm">
          <thead>
            <tr className="border-b border-border bg-surface-muted/50 text-left">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-3 py-2 break-words text-xs font-semibold uppercase tracking-wide text-muted ${col.className ?? ''}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={[
                  'border-b border-border/60 last:border-0',
                  onRowClick ? 'cursor-pointer hover:bg-primary/5' : 'hover:bg-surface-muted/40',
                ].join(' ')}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`min-w-0 break-words px-3 py-2 align-middle ${col.className ?? ''}`}
                  >
                    {col.render
                      ? col.render(row)
                      : String((row as Record<string, unknown>)[col.key] ?? '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-3 py-2 text-xs text-muted">
        <span>
          {rows.length} row{rows.length === 1 ? '' : 's'} · page {safePage + 1} of {pageCount}
        </span>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
          <label className="flex items-center gap-1">
            Rows
            <select
              className="min-h-11 rounded border border-border bg-surface px-1.5 py-1 text-xs"
              value={pageSize}
              onChange={(event) => {
                setPageSize(Number(event.target.value));
                setPage(0);
              }}
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
          <button
            className="w-full rounded border border-border min-h-11 px-2 py-1 disabled:opacity-40 sm:w-auto"
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={safePage === 0}
          >
            Previous
          </button>
          <button
            className="w-full rounded border border-border min-h-11 px-2 py-1 disabled:opacity-40 sm:w-auto"
            onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
            disabled={safePage >= pageCount - 1}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
