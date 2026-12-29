import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { X } from 'lucide-react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AdminPageShell, ClearableInput, DateInput, Input, Select } from '../components/ui';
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

  it('renders EmptyNote without action slots and with blank or missing messages', () => {
    const { rerender } = render(<EmptyNote>No compliance findings</EmptyNote>);

    const note = screen.getByRole('status');
    expect(note.tagName).toBe('P');
    expect(note.classList.contains('p-8')).toBe(true);
    expect(note.classList.contains('p-4')).toBe(false);
    expect(note.textContent).toBe('No compliance findings');

    rerender(<EmptyNote />);
    expect(screen.getByRole('status').textContent).toBe('Nothing here yet.');

    rerender(<EmptyNote>{'   '}</EmptyNote>);
    expect(screen.getByRole('status').textContent).toBe('Nothing here yet.');
  });

  it('renders ErrorNote defaults, arrays, elements and secondary actions', () => {
    const { rerender } = render(<ErrorNote />);

    expect(screen.getByRole('alert').textContent).toContain(
      'Something went wrong. Please try again.'
    );
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();

    const onRetry = vi.fn();
    rerender(<ErrorNote onRetry={onRetry} secondaryAction={<button type="button">Docs</button>} />);
    expect(screen.getByRole('button', { name: 'Docs' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledOnce();

    rerender(<ErrorNote secondaryAction={<span>Alt</span>} />);
    expect(screen.getByText('Alt')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();

    rerender(<ErrorNote>{[' ', 'Array error']}</ErrorNote>);
    expect(screen.getByRole('alert').textContent).toContain('Array error');

    rerender(
      <ErrorNote>
        <span>Element error</span>
      </ErrorNote>
    );
    expect(screen.getByText('Element error')).toBeTruthy();

    rerender(<ErrorNote>{false}</ErrorNote>);
    expect(screen.getByRole('alert').textContent).toContain('Something went wrong.');
  });

  it('renders AdminPageShell with breadcrumb, avatar, actions and related links', () => {
    render(
      <MemoryRouter>
        <AdminPageShell
          title="Compliance overview"
          description="Owner compliance status"
          avatar={<span>AV</span>}
          actions={<Button>Run check</Button>}
          breadcrumb={<nav aria-label="Page breadcrumb">Compliance trail</nav>}
          relatedLinks={[{ label: 'Compliance guide', to: '/docs' }]}
          relatedLabel="Related compliance links"
          className="extra-shell-class"
        >
          <p>Shell body</p>
        </AdminPageShell>
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'Compliance overview' })).toBeTruthy();
    expect(screen.getByText('Owner compliance status')).toBeTruthy();
    expect(screen.getByText('AV')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Run check' })).toBeTruthy();
    expect(screen.getByText('Compliance trail')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Compliance guide' })).toBeTruthy();
    expect(screen.getByText('Shell body')).toBeTruthy();
  });
});

describe('shared form controls used by compliance views', () => {
  it('renders Input with native props and focus tokens', () => {
    const onChange = vi.fn();
    render(<Input type="number" value="5" onChange={onChange} aria-label="Compliance priority" />);

    const input = screen.getByLabelText('Compliance priority');
    expect(input.getAttribute('type')).toBe('number');
    fireEvent.change(input, { target: { value: '6' } });
    expect(onChange).toHaveBeenCalled();
  });

  it('renders ClearableInput with leading icon, clear button and disabled states', () => {
    const onChange = vi.fn();
    const onKeyDown = vi.fn();
    const { rerender } = render(
      <ClearableInput
        value="hello"
        onChange={onChange}
        onKeyDown={onKeyDown}
        aria-label="Search compliance"
        leadingIcon={<svg data-testid="leading-icon" aria-hidden="true" />}
      />
    );

    const input = screen.getByLabelText('Search compliance');
    expect(input.classList.contains('pl-10')).toBe(true);
    expect(screen.getByTestId('leading-icon')).toBeTruthy();
    fireEvent.change(input, { target: { value: 'world' } });
    expect(onChange).toHaveBeenCalledWith('world');
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(onKeyDown).toHaveBeenCalled();

    onChange.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Clear Search compliance' }));
    expect(onChange).toHaveBeenCalledWith('');

    rerender(<ClearableInput value="hello" onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Clear input' })).toBeTruthy();
    expect(screen.getByRole('textbox').classList.contains('pl-10')).toBe(false);

    rerender(<ClearableInput value="" onChange={onChange} />);
    expect(screen.queryByRole('button', { name: /Clear/ })).toBeNull();

    rerender(<ClearableInput value="hello" onChange={onChange} disabled />);
    expect(screen.queryByRole('button', { name: /Clear/ })).toBeNull();
  });

  it('renders DateInput trigger with full props and forwards a selected ISO date', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = render(<DateInput aria-label="Compliance date" />);

    const minimal = screen.getByLabelText('Compliance date');
    expect(minimal.textContent).toContain('Pick a date');

    rerender(
      <DateInput
        id="compliance-date"
        name="compliance_date"
        aria-label="Compliance date"
        aria-describedby="date-help"
        aria-invalid
        aria-busy
        min="2026-01-01"
        max="2026-01-31"
        value="2026-01-15"
        onChange={onChange}
      />
    );
    const trigger = screen.getByLabelText('Compliance date');
    expect(trigger.id).toBe('compliance-date');
    expect(trigger.textContent).toBe('January 15, 2026');
    expect(trigger.getAttribute('aria-describedby')).toBe('date-help');
    expect(trigger.getAttribute('aria-invalid')).toBe('true');
    expect(trigger.getAttribute('aria-busy')).toBe('true');

    await user.click(trigger);
    await user.click(await screen.findByRole('button', { name: /January 16th, 2026/ }));
    expect(onChange).toHaveBeenCalledWith({
      target: { name: 'compliance_date', value: '2026-01-16' },
      currentTarget: { name: 'compliance_date', value: '2026-01-16' },
      type: 'change',
    });
  });

  it('renders Select with label, error and ARIA props, and forwards selections including empty', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const first = render(
      <>
        <span id="select-help">Choose one</span>
        <Select
          id="compliance-select"
          value="open"
          onChange={onChange}
          options={['all', { value: 'open', label: 'Open' }]}
          label="Compliance state"
          error="Choose a state"
          aria-describedby="select-help"
          aria-invalid={false}
          aria-busy
        />
      </>
    );

    const trigger = screen.getByRole('combobox', { name: 'Compliance state' });
    expect(trigger.getAttribute('aria-invalid')).toBe('true');
    expect(trigger.getAttribute('aria-busy')).toBe('true');
    expect(trigger.getAttribute('aria-describedby')).toContain('select-help');
    expect(screen.getByText('Choose a state')).toBeTruthy();

    await user.click(trigger);
    await user.click(await screen.findByRole('option', { name: 'all' }));
    expect(onChange).toHaveBeenCalledWith('all');
    first.unmount();
    onChange.mockClear();

    const { unmount } = render(
      <Select
        value="all"
        onChange={onChange}
        options={['all', { value: '', label: 'None' }]}
        aria-label="Empty option select"
      />
    );
    await user.click(screen.getByRole('combobox', { name: 'Empty option select' }));
    await user.click(await screen.findByRole('option', { name: 'None' }));
    expect(onChange).toHaveBeenCalledWith('');
    unmount();
  });
});
