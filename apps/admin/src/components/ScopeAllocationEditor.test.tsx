import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ScopeAllocationEditor from './ScopeAllocationEditor';
import { updateAllocations } from '../lib/oracle';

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

    expect(await screen.findByText('allocations must sum to exactly 100 (got 99)')).toBeTruthy();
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
});
