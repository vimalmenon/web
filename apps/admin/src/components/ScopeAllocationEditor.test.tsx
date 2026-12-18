import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ScopeAllocationEditor from './ScopeAllocationEditor';
import { updateAllocations, type ScopeAllocations } from '../lib/oracle';
import { assertResponsiveGrid } from '../test-utils/responsiveClasses';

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
    assertResponsiveGrid(grid as HTMLElement);
  });
});
