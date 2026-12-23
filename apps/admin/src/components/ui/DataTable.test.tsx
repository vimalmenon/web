import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { chooseSelectOption } from '../../test/select';
import DataTable, { type Column } from './DataTable';

describe('DataTable responsive layout compliance', () => {
  afterEach(cleanup);

  type Row = { id: string; name: string };
  const columns: Column<Row>[] = [
    { key: 'id', header: 'ID' },
    { key: 'name', header: 'Name' },
  ];
  const rows: Row[] = [
    { id: '1', name: 'Alpha' },
    { id: '2', name: 'Beta' },
  ];

  it('wraps the table in an overflow-x-auto container inside an overflow-hidden root', () => {
    render(<DataTable columns={columns} rows={rows} rowKey={(row) => row.id} />);

    const table = screen.getByRole('table');
    const scrollWrapper = table.parentElement;
    const root = scrollWrapper?.parentElement;
    expect(scrollWrapper?.classList.contains('overflow-x-auto')).toBe(true);
    expect(root?.classList.contains('overflow-hidden')).toBe(true);
    expect(scrollWrapper?.tagName).toBe('DIV');
    expect(root?.tagName).toBe('DIV');
  });

  it('has no fixed pixel width classes on the component root', () => {
    const { container } = render(
      <DataTable columns={columns} rows={rows} rowKey={(row) => row.id} />
    );

    const root = container.firstElementChild as HTMLElement;
    expect(root).toBeTruthy();
    const fixedWidth = /^(?:-)?(?:w|min-w|max-w|basis|flex-basis)-\[/;
    for (const token of root.classList) {
      expect(token).not.toMatch(fixedWidth);
      expect(token).not.toMatch(/^w-px$|^min-w-px$|^max-w-px$/);
    }
    expect(root.style.width).toBe('');
  });

  it('uses no bare grid-cols-3 classes without responsive prefixes anywhere in the table', () => {
    const { container } = render(
      <DataTable columns={columns} rows={rows} rowKey={(row) => row.id} />
    );

    const root = container.firstElementChild;
    const elements = root ? [root, ...root.querySelectorAll('*')] : [];
    const allClasses = elements.flatMap((el) => [...el.classList]);
    expect(allClasses.filter((name) => name === 'grid-cols-3')).toEqual([]);
    expect(container.querySelector('.grid-cols-3')).toBeNull();
  });

  it('gives pager controls 44px touch targets, stacking mobile buttons, and wrapping headers and cells', () => {
    render(<DataTable columns={columns} rows={rows} rowKey={(row) => row.id} />);

    for (const name of ['Previous', 'Next']) {
      const button = screen.getByRole('button', { name });
      expect(button.classList.contains('min-h-11')).toBe(true);
      expect(button.classList.contains('w-full')).toBe(true);
      expect(button.classList.contains('sm:w-auto')).toBe(true);
    }

    const pageSize = screen.getByRole('combobox', { name: 'Rows' });
    expect(pageSize.classList.contains('min-h-11')).toBe(true);

    const controls = screen.getByRole('button', { name: 'Previous' }).parentElement;
    for (const name of ['flex-col', 'w-full', 'sm:flex-row', 'sm:w-auto', 'sm:items-center']) {
      expect(controls?.classList.contains(name)).toBe(true);
    }

    for (const element of [
      ...screen.getAllByRole('columnheader'),
      ...screen.getAllByRole('cell'),
    ]) {
      expect(element.classList.contains('break-words')).toBe(true);
      expect(element.classList.contains('truncate')).toBe(false);
    }
    expect(document.querySelector('.truncate')).toBeNull();
  });
});

describe('DataTable rendering, paging and states', () => {
  afterEach(cleanup);

  type Row = { id: string; name: string };
  const columns: Column<Row>[] = [
    { key: 'id', header: 'ID' },
    { key: 'name', header: 'Name', render: (row) => <strong>{row.name}</strong> },
  ];
  const makeRows = (count: number): Row[] =>
    Array.from({ length: count }, (_, i) => ({ id: String(i + 1), name: `Row ${i + 1}` }));

  it('renders headers, rows, row count caption and single-row grammar', () => {
    render(<DataTable columns={columns} rows={makeRows(1)} rowKey={(row) => row.id} />);

    expect(screen.getByRole('columnheader', { name: 'ID' })).toBeTruthy();
    expect(screen.getByRole('columnheader', { name: 'Name' })).toBeTruthy();
    expect(screen.getByRole('cell', { name: '1' })).toBeTruthy();
    const nameCell = screen.getByRole('cell', { name: 'Row 1' });
    expect(nameCell.querySelector('strong')?.textContent).toBe('Row 1');
    expect(screen.getByText('1 row · page 1 of 1')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Previous' }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByRole('button', { name: 'Next' }).hasAttribute('disabled')).toBe(true);
  });

  it('calls onRowClick and pages forward and backward', () => {
    const onRowClick = vi.fn<(row: Row) => void>();
    render(
      <DataTable
        columns={columns}
        rows={makeRows(25)}
        rowKey={(row) => row.id}
        initialPageSize={10}
        onRowClick={onRowClick}
      />
    );

    const next = screen.getByRole('button', { name: 'Next' });
    const previous = screen.getByRole('button', { name: 'Previous' });
    expect(screen.getByText('25 rows · page 1 of 3')).toBeTruthy();
    expect(screen.getByRole('cell', { name: 'Row 1' })).toBeTruthy();
    expect(screen.getByRole('cell', { name: 'Row 10' })).toBeTruthy();
    expect(screen.queryByRole('cell', { name: 'Row 11' })).toBeNull();
    expect(next.hasAttribute('disabled')).toBe(false);
    expect(previous.hasAttribute('disabled')).toBe(true);

    fireEvent.click(next);
    expect(screen.getByText('25 rows · page 2 of 3')).toBeTruthy();
    expect(screen.getByRole('cell', { name: 'Row 11' })).toBeTruthy();
    expect(screen.queryByRole('cell', { name: 'Row 1' })).toBeNull();

    fireEvent.click(previous);
    expect(screen.getByText('25 rows · page 1 of 3')).toBeTruthy();
    fireEvent.click(screen.getByRole('cell', { name: 'Row 2' }));
    expect(onRowClick).toHaveBeenCalledExactlyOnceWith({ id: '2', name: 'Row 2' });
  });

  it('resets to page 1 when page size changes', async () => {
    render(
      <DataTable
        columns={columns}
        rows={makeRows(25)}
        rowKey={(row) => row.id}
        initialPageSize={10}
        pageSizeOptions={[10, 20, 50]}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('25 rows · page 2 of 3')).toBeTruthy();

    const pageSize = screen.getByRole('combobox', { name: 'Rows' });
    await chooseSelectOption(pageSize, '20');
    expect(screen.getByText('25 rows · page 1 of 2')).toBeTruthy();
    expect(screen.getByRole('cell', { name: 'Row 1' })).toBeTruthy();
    expect(screen.getByRole('cell', { name: 'Row 20' })).toBeTruthy();
    expect(screen.queryByRole('cell', { name: 'Row 21' })).toBeNull();

    await chooseSelectOption(pageSize, '50');
    expect(screen.getByText('25 rows · page 1 of 1')).toBeTruthy();
    expect(screen.getByRole('cell', { name: 'Row 25' })).toBeTruthy();
  });

  it('renders error, loading and empty states', () => {
    const { rerender } = render(
      <DataTable
        columns={columns}
        rows={makeRows(1)}
        rowKey={(row) => row.id}
        error="Could not load"
      />
    );

    expect(screen.getByRole('alert').textContent).toBe('Could not load');
    expect(screen.queryByRole('table')).toBeNull();

    rerender(<DataTable columns={columns} rows={[]} rowKey={(row) => row.id} loading />);
    expect(screen.getByText('Loading').closest('[aria-busy="true"]')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();

    rerender(
      <DataTable columns={columns} rows={[]} rowKey={(row) => row.id} emptyLabel="No leads yet." />
    );
    expect(screen.getByText('No leads yet.')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
  });
});
