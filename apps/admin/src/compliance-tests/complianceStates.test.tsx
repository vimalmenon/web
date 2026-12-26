import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { X } from 'lucide-react';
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
    const clear = screen.getByRole('button', { name: 'Clear filters' });
    expect(clear.classList.contains('min-h-11')).toBe(true);
    expect(clear.getAttribute('type')).toBe('button');
    fireEvent.click(clear);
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
    const retry = within(alert).getByRole('button', { name: 'Retry' });
    expect(retry.classList.contains('min-h-11')).toBe(true);
    fireEvent.click(retry);
    expect(onRetry).toHaveBeenCalledOnce();

    rerender(<CompliancePanel error={false} onRetry={onRetry} />);

    expect(screen.getByText('Compliance results')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('renders shared Button actions with accessible names and min-h-11 touch targets', () => {
    const onRun = vi.fn();
    const onDismiss = vi.fn();

    function ComplianceActions() {
      return (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button variant="primary" onClick={onRun}>
            Run compliance check
          </Button>
          <Button aria-label="Dismiss compliance finding" onClick={onDismiss}>
            <X aria-hidden="true" />
          </Button>
        </div>
      );
    }

    const { container } = render(<ComplianceActions />);
    const run = screen.getByRole('button', { name: 'Run compliance check' });
    const dismiss = screen.getByRole('button', { name: 'Dismiss compliance finding' });

    for (const button of [run, dismiss]) {
      expect(button.classList.contains('min-h-11')).toBe(true);
      expect(button.classList.contains('inline-flex')).toBe(true);
      expect(button.classList.contains('rounded-lg')).toBe(true);
    }
    expect(dismiss.querySelector('svg[aria-hidden="true"]')).not.toBeNull();

    const actions = container.firstElementChild;
    expect(actions?.classList.contains('flex-col')).toBe(true);
    expect(actions?.classList.contains('sm:flex-row')).toBe(true);

    fireEvent.click(run);
    fireEvent.click(dismiss);
    expect(onRun).toHaveBeenCalledOnce();
    expect(onDismiss).toHaveBeenCalledOnce();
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
    expect(screen.getByRole('status', { name: 'Loading' })).toBeTruthy();

    rerender(<ComplianceResults loading={false} items={['Story COM-1', 'Story COM-2']} />);

    const results = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(results.map((item) => item.textContent)).toEqual(['Story COM-1', 'Story COM-2']);
    expect(screen.queryByText('Loading')).toBeNull();
    expect(container.querySelector('[aria-busy="true"]')).toBeNull();
  });
});

describe('scope-optional compliance states', () => {
  function ScopedComplianceState({
    scope,
    loading = false,
    error = false,
    items = [],
  }: {
    scope?: string;
    loading?: boolean;
    error?: boolean;
    items?: string[];
  }) {
    return (
      <section aria-label="Scoped compliance states">
        {scope ? (
          <p>
            Scope: <span>{scope}</span>
          </p>
        ) : null}
        {loading ? (
          <Skeleton rows={2} />
        ) : error ? (
          <ErrorNote onRetry={() => undefined}>Could not load compliance results.</ErrorNote>
        ) : items.length === 0 ? (
          <EmptyNote>No compliance findings</EmptyNote>
        ) : (
          <ul>
            {items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </section>
    );
  }

  it('renders empty, error, and loading states correctly without scope', () => {
    const { rerender } = render(<ScopedComplianceState />);

    expect(screen.getByText('No compliance findings')).toBeTruthy();
    expect(screen.queryByText(/Scope:/)).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByText('Loading')).toBeNull();

    rerender(<ScopedComplianceState error />);
    expect(screen.getByRole('alert').textContent).toContain('Could not load compliance results.');
    expect(screen.queryByText(/Scope:/)).toBeNull();

    rerender(<ScopedComplianceState loading />);
    expect(screen.getByRole('status', { name: 'Loading' })).toBeTruthy();
    expect(screen.queryByText(/Scope:/)).toBeNull();
    expect(screen.queryByText('No compliance findings')).toBeNull();
  });

  it('renders states with scope present and keeps the scope context visible', () => {
    const { rerender } = render(<ScopedComplianceState scope="profile:admin" />);

    expect(screen.getByText('profile:admin')).toBeTruthy();
    expect(screen.getByText('No compliance findings')).toBeTruthy();

    rerender(<ScopedComplianceState scope="profile:admin" error />);
    expect(screen.getByRole('alert').textContent).toContain('Could not load compliance results.');
    expect(screen.getByText('profile:admin')).toBeTruthy();
    expect(
      within(screen.getByRole('alert'))
        .getByRole('button', { name: 'Retry' })
        .classList.contains('min-h-11')
    ).toBe(true);

    rerender(<ScopedComplianceState scope="profile:admin" loading />);
    expect(screen.getByRole('status', { name: 'Loading' })).toBeTruthy();
    expect(screen.getByText('profile:admin')).toBeTruthy();

    rerender(<ScopedComplianceState scope="profile:admin" items={['Story COM-1']} />);
    expect(within(screen.getByRole('list')).getByRole('listitem').textContent).toBe('Story COM-1');
    expect(screen.getByText('profile:admin')).toBeTruthy();
  });
});
