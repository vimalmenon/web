import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button, EmptyNote, ErrorNote, Skeleton } from './uiBarrel';

afterEach(cleanup);

describe('compliance states', () => {
  it('renders the shared EmptyNote with expected text and actions when the list is empty', () => {
    const onClear = vi.fn();

    function ComplianceList({ items }: { items: string[] }) {
      return items.length === 0 ? (
        <EmptyNote actions={<Button onClick={onClear}>Clear filters</Button>}>
          No compliance findings
        </EmptyNote>
      ) : (
        <ul>
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      );
    }

    const { rerender } = render(<ComplianceList items={[]} />);

    const note = screen.getByText('No compliance findings');
    expect(note.classList.contains('border-dashed')).toBe(true);
    expect(note.classList.contains('rounded-card')).toBe(true);
    expect(screen.queryByRole('list')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(onClear).toHaveBeenCalledOnce();

    rerender(<ComplianceList items={['Story COM-1']} />);

    expect(within(screen.getByRole('list')).getByRole('listitem').textContent).toBe('Story COM-1');
    expect(screen.queryByText('No compliance findings')).toBeNull();
  });

  it('renders the shared ErrorNote with alert role and expected text on error state', () => {
    function CompliancePanel({ error, onRetry }: { error: boolean; onRetry: () => void }) {
      return error ? (
        <ErrorNote onRetry={onRetry}>Could not load compliance results.</ErrorNote>
      ) : (
        <p>Compliance results</p>
      );
    }

    const onRetry = vi.fn();
    const { rerender } = render(<CompliancePanel error onRetry={onRetry} />);

    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Could not load compliance results.');
    fireEvent.click(within(alert).getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledOnce();

    rerender(<CompliancePanel error={false} onRetry={onRetry} />);

    expect(screen.getByText('Compliance results')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('renders the shared Skeleton loading state while results load', () => {
    const { container } = render(<Skeleton rows={3} />);

    const skeleton = container.firstElementChild;
    expect(skeleton?.getAttribute('aria-busy')).toBe('true');
    expect(skeleton?.querySelectorAll('.animate-pulse')).toHaveLength(3);
    expect(screen.getByText('Loading').classList.contains('sr-only')).toBe(true);
  });

  it('renders the shared Skeleton while compliance results load, then swaps to results', () => {
    function ComplianceResults({ loading, items }: { loading: boolean; items: string[] }) {
      return loading ? (
        <Skeleton rows={4} />
      ) : (
        <ul>
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      );
    }

    const { container, rerender } = render(<ComplianceResults loading items={[]} />);

    const loading = screen.getByText('Loading');
    expect(loading.classList.contains('sr-only')).toBe(true);
    expect(loading.closest('[aria-busy="true"]')?.querySelectorAll('.animate-pulse')).toHaveLength(
      4
    );
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();

    rerender(<ComplianceResults loading={false} items={['Story COM-1', 'Story COM-2']} />);

    const results = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(results.map((item) => item.textContent)).toEqual(['Story COM-1', 'Story COM-2']);
    expect(screen.queryByText('Loading')).toBeNull();
    expect(container.querySelector('[aria-busy="true"]')).toBeNull();
  });
});
