import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ScopeAllocationEditor from './ScopeAllocationEditor';
import { updateAllocations, type ScopeAllocations } from '../lib/oracle';

vi.mock('../lib/oracle', () => ({ updateAllocations: vi.fn() }));

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(updateAllocations).mockResolvedValue({
    admin: 20,
    vimalmenon: 30,
    completeautomate: 50,
  });
});

describe('ScopeAllocationEditor', () => {
  it('saves a valid allocation split and refreshes', async () => {
    const onSaved = vi.fn();
    render(
      <ScopeAllocationEditor
        allocations={{ admin: 20, vimalmenon: 30, completeautomate: 50 }}
        isAdmin
        onSaved={onSaved}
      />
    );

    fireEvent.change(screen.getByLabelText('Admin'), { target: { value: '25' } });
    fireEvent.change(screen.getByLabelText('Vimal Menon'), { target: { value: '25' } });

    const saveButton = screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement;
    expect(saveButton.disabled).toBe(false);
    fireEvent.click(saveButton);

    await waitFor(() =>
      expect(updateAllocations).toHaveBeenCalledWith({
        admin: 25,
        vimalmenon: 25,
        completeautomate: 50,
      })
    );
    expect(onSaved).toHaveBeenCalled();
  });

  it('disables Save while the update is pending and prevents a duplicate submit', async () => {
    let resolvePersisted!: (value: ScopeAllocations) => void;
    const pending = new Promise<ScopeAllocations>((resolve) => {
      resolvePersisted = resolve;
    });
    vi.mocked(updateAllocations).mockReturnValue(pending);
    const onSaved = vi.fn();
    render(
      <ScopeAllocationEditor
        allocations={{ admin: 20, vimalmenon: 30, completeautomate: 50 }}
        isAdmin
        onSaved={onSaved}
      />
    );

    fireEvent.change(screen.getByLabelText('Admin'), { target: { value: '25' } });
    fireEvent.change(screen.getByLabelText('Vimal Menon'), { target: { value: '25' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    const savingButton = screen.getByRole('button', { name: 'Saving…' }) as HTMLButtonElement;
    expect(savingButton.disabled).toBe(true);
    fireEvent.click(savingButton);
    expect(updateAllocations).toHaveBeenCalledTimes(1);

    resolvePersisted({ admin: 25, vimalmenon: 25, completeautomate: 50 });
    await waitFor(() => {
      const saveButton = screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement;
      expect(saveButton.disabled).toBe(false);
      expect(screen.getByText('Saved')).toBeTruthy();
      expect(onSaved).toHaveBeenCalled();
    });
  });

  it('displays the persisted allocations rather than the submitted values', async () => {
    vi.mocked(updateAllocations).mockResolvedValue({
      admin: 26,
      vimalmenon: 24,
      completeautomate: 50,
    });
    render(
      <ScopeAllocationEditor
        allocations={{ admin: 20, vimalmenon: 30, completeautomate: 50 }}
        isAdmin
        onSaved={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText('Admin'), { target: { value: '25' } });
    fireEvent.change(screen.getByLabelText('Vimal Menon'), { target: { value: '25' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect((screen.getByLabelText('Admin') as HTMLInputElement).value).toBe('26');
      expect((screen.getByLabelText('Vimal Menon') as HTMLInputElement).value).toBe('24');
      expect((screen.getByLabelText('Complete Automate') as HTMLInputElement).value).toBe('50');
    });
  });

  it('disables Save while the sum is not 100', () => {
    render(
      <ScopeAllocationEditor
        allocations={{ admin: 20, vimalmenon: 30, completeautomate: 50 }}
        isAdmin
        onSaved={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText('Admin'), { target: { value: '25' } });

    expect((screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/must equal 100/)).toBeTruthy();
  });

  it('describes each input and announces changes to the total', () => {
    render(
      <ScopeAllocationEditor
        allocations={{ admin: 20, vimalmenon: 30, completeautomate: 50 }}
        isAdmin
        onSaved={vi.fn()}
      />
    );

    for (const [label, key, stored] of [
      ['Admin', 'admin', 20],
      ['Vimal Menon', 'vimalmenon', 30],
      ['Complete Automate', 'completeautomate', 50],
    ] as const) {
      const input = screen.getByLabelText(label);
      const hintId = `scope-allocation-${key}-hint`;
      expect(input.id).toBe(`scope-allocation-${key}`);
      expect(input.getAttribute('aria-describedby')).toBe(hintId);
      expect(input.hasAttribute('aria-invalid')).toBe(false);
      const hint = document.getElementById(hintId)?.textContent;
      expect(hint).toContain('Minimum 10%');
      expect(hint).toContain(`10-point change from stored ${stored}%`);
      expect(hint).toContain('total 100');
      expect(input.classList.contains('min-h-11')).toBe(true);
      expect(input.classList.contains('focus-visible:outline-primary')).toBe(true);
    }

    expect(screen.getByText(/at least 10%.*at most 10 points.*must total 100/)).toBeTruthy();
    const totalRule = screen.getByRole('status');
    expect(totalRule.getAttribute('aria-live')).toBe('polite');
    expect(totalRule.textContent).toContain('must total 100 (currently 100)');

    fireEvent.change(screen.getByLabelText('Admin'), { target: { value: '25' } });
    expect(totalRule.textContent).toContain('must total 100 (currently 105)');
  });

  it.each([
    {
      rule: 'minimum',
      allocations: { admin: 15, vimalmenon: 35, completeautomate: 50 },
      admin: '5',
      vimalmenon: '45',
      error: 'Minimum 10% per profile — entered 5%.',
    },
    {
      rule: 'maximum swing',
      allocations: { admin: 20, vimalmenon: 30, completeautomate: 50 },
      admin: '31',
      vimalmenon: '19',
      error: 'Max 10-point swing per save — stored 20%, entered 31%.',
    },
  ])('blocks Save when the $rule rule fails despite a valid total', (testCase) => {
    render(<ScopeAllocationEditor allocations={testCase.allocations} isAdmin onSaved={vi.fn()} />);

    const admin = screen.getByLabelText('Admin');
    fireEvent.change(admin, { target: { value: testCase.admin } });
    fireEvent.change(screen.getByLabelText('Vimal Menon'), {
      target: { value: testCase.vimalmenon },
    });

    const errorId = 'scope-allocation-admin-error';
    expect(screen.getByText(testCase.error).id).toBe(errorId);
    expect(admin.getAttribute('aria-invalid')).toBe('true');
    expect(admin.getAttribute('aria-describedby')).toBe(`scope-allocation-admin-hint ${errorId}`);
    expect(screen.getByText('Total: 100 / 100')).toBeTruthy();

    const saveButton = screen.getByRole<HTMLButtonElement>('button', { name: 'Save' });
    expect(saveButton.disabled).toBe(true);
    fireEvent.click(saveButton);
    expect(updateAllocations).not.toHaveBeenCalled();
  });

  it.each([
    ['0', 'Minimum 10% per profile — entered 0%.'],
    ...['', '10.5', '-1', '101'].map((value) => [value, 'Enter a whole number from 10 to 100.']),
  ])('shows the appropriate field error for "%s"', (value, error) => {
    render(
      <ScopeAllocationEditor
        allocations={{ admin: 20, vimalmenon: 30, completeautomate: 50 }}
        isAdmin
        onSaved={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText('Admin'), { target: { value } });

    expect(screen.getByText(error)).toBeTruthy();
  });

  it('surfaces a 400 error without losing entered values', async () => {
    vi.mocked(updateAllocations).mockRejectedValue(
      new Error('allocations must sum to exactly 100 (got 99)')
    );
    render(
      <ScopeAllocationEditor
        allocations={{ admin: 20, vimalmenon: 30, completeautomate: 50 }}
        isAdmin
        onSaved={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText('Admin'), { target: { value: '25' } });
    fireEvent.change(screen.getByLabelText('Vimal Menon'), { target: { value: '25' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('allocations must sum to exactly 100 (got 99)');
    expect((screen.getByLabelText('Admin') as HTMLInputElement).value).toBe('25');
  });

  it('renders read-only for non-admin users', () => {
    render(
      <ScopeAllocationEditor
        allocations={{ admin: 20, vimalmenon: 30, completeautomate: 50 }}
        isAdmin={false}
        onSaved={vi.fn()}
      />
    );

    expect(screen.queryByLabelText('Admin')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
    expect(screen.getByText('20')).toBeTruthy();
  });

  it('renders its field grid with mobile-first responsive columns', () => {
    const { container } = render(
      <ScopeAllocationEditor
        allocations={{ admin: 20, vimalmenon: 30, completeautomate: 50 }}
        isAdmin
        onSaved={vi.fn()}
      />
    );

    const grid = container.querySelector<HTMLElement>('.grid');
    expect(grid).not.toBeNull();
    expect(grid?.querySelectorAll('label')).toHaveLength(3);
    for (const className of ['min-w-0', 'grid-cols-1', 'sm:grid-cols-3']) {
      expect(grid?.classList.contains(className)).toBe(true);
    }
    for (const className of ['sm:grid-cols-2', 'lg:grid-cols-3', 'grid-cols-2', 'grid-cols-3']) {
      expect(grid?.classList.contains(className)).toBe(false);
    }

    const saveButton = screen.getByRole('button', { name: 'Save' });
    for (const className of ['min-h-11', 'w-full', 'sm:w-auto']) {
      expect(saveButton.classList.contains(className)).toBe(true);
    }
  });
});
