import { useMemo, useState } from 'react';
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table';
import { EmptyNote, ErrorNote, Select, Skeleton } from './index';
import { focusRing } from '../../lib/focusRing';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './table';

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
  onRetry?: () => void;
  onRowClick?: (row: T) => void;
  initialPageSize?: number;
  pageSizeOptions?: number[];
}

/**
 * Data table built on the shadcn/ui DataTable pattern: the shadcn Table
 * primitives (table.tsx) driven by @tanstack/react-table for column definitions,
 * row model and client-side pagination. Keeps the existing props API.
 */
export default function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  error = null,
  emptyLabel = 'Nothing here yet.',
  onRetry,
  onRowClick,
  initialPageSize = 20,
  pageSizeOptions = [10, 20, 50],
}: DataTableProps<T>) {
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);

  const columnDefs = useMemo<ColumnDef<T>[]>(
    () =>
      columns.map((col) => ({
        id: col.key,
        header: col.header,
        accessorFn: (row) => (row as Record<string, unknown>)[col.key],
        cell: (info) =>
          col.render ? col.render(info.row.original) : String(info.getValue() ?? ''),
      })),
    [columns]
  );

  const table = useReactTable({
    data: rows,
    columns: columnDefs,
    state: { pagination: { pageIndex: safePage, pageSize } },
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  if (error) {
    return <ErrorNote onRetry={onRetry}>{error}</ErrorNote>;
  }

  if (loading && rows.length === 0) {
    return <Skeleton rows={5} label="Loading" />;
  }

  if (rows.length === 0) {
    return <EmptyNote>{emptyLabel}</EmptyNote>;
  }

  return (
    <div className="min-w-0 max-w-full overflow-hidden rounded-card border border-border bg-surface">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow
              key={headerGroup.id}
              className="border-b border-border bg-surface-muted/50 text-left"
            >
              {headerGroup.headers.map((header) => {
                const col = columns.find((c) => c.key === header.column.id);
                return (
                  <TableHead key={header.id} className={col?.className}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row) => (
            <TableRow
              key={rowKey(row.original)}
              onClick={onRowClick ? () => onRowClick(row.original) : undefined}
              className={[
                'border-b border-border last:border-0',
                onRowClick ? 'cursor-pointer hover:bg-primary/5' : 'hover:bg-surface-muted/40',
              ].join(' ')}
            >
              {row.getVisibleCells().map((cell) => {
                const col = columns.find((c) => c.key === cell.column.id);
                return (
                  <TableCell key={cell.id} className={col?.className}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-3 py-2 text-xs text-muted">
        <span>
          {rows.length} row{rows.length === 1 ? '' : 's'} · page {safePage + 1} of {pageCount}
        </span>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
          <label className="flex items-center gap-1">
            Rows
            <Select
              value={String(pageSize)}
              onChange={(value) => {
                setPageSize(Number(value));
                setPage(0);
              }}
              options={pageSizeOptions.map(String)}
            />
          </label>
          <button
            className={`w-full rounded border border-border min-h-11 px-2 py-1 disabled:opacity-40 sm:w-auto ${focusRing}`}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={safePage === 0}
          >
            Previous
          </button>
          <button
            className={`w-full rounded border border-border min-h-11 px-2 py-1 disabled:opacity-40 sm:w-auto ${focusRing}`}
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
