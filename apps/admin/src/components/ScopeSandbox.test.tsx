import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ScopeSandbox from './ScopeSandbox';
import {
  applyScopeSimulation,
  getOracleScope,
  simulateScopeChange,
  type SimulationResult,
} from '../lib/oracle';

vi.mock('../lib/oracle', () => ({
  getOracleScope: vi.fn(),
  simulateScopeChange: vi.fn(),
  applyScopeSimulation: vi.fn(),
}));

const scope = {
  scope_text: 'Platform scope text',
  in_scope: ['admin console'],
  out_of_scope: ['finance'],
  version: 3,
  updated_at: 't0',
  updated_by: 'vimal',
  history: [],
};

function stagedResult(): SimulationResult {
  return {
    id: 'sim-1',
    status: 'staged',
    requested_by: 'admin',
    requested_at: 't1',
    base_version: 3,
    proposed_scope_text: 'Updated platform scope',
    proposed_in_scope: ['admin console'],
    proposed_out_of_scope: ['finance'],
    diff: {
      scope_text_changed: true,
      scope_text_unified: '- old\\n+ new',
      features: { added: ['admin'], removed: ['payments'] },
      stories: [
        {
          identifier: 'COM-1',
          title: 'Payment flow',
          state: 'open',
          feature: 'payments',
          effect: 'orphaned',
        },
      ],
      orphaned_count: 1,
      reclassified_count: 0,
      focus_areas: [
        {
          name: 'Checkout',
          feature: 'payments',
          effect: 'orphaned',
        },
      ],
    },
    errors: [],
    applied_version: null,
    applied_at: null,
    audit_ref: null,
  };
}

function invalidResult(): SimulationResult {
  return {
    ...stagedResult(),
    status: 'invalid',
    diff: null,
    errors: [
      {
        feature: 'payments',
        conflicting_story_ids: ['COM-1'],
        message: 'blocked',
      },
    ],
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getOracleScope).mockResolvedValue(scope);
});

afterEach(cleanup);

describe('ScopeSandbox', () => {
  it('renders the stage form and no-changes banner', async () => {
    render(<ScopeSandbox />);

    expect(await screen.findByLabelText('Proposed scope description')).toBeTruthy();
    expect(screen.getByText(/no changes saved/i)).toBeTruthy();
  });

  it('runs a simulation with staged values and renders the diff', async () => {
    vi.mocked(simulateScopeChange).mockResolvedValue(stagedResult());
    render(<ScopeSandbox />);

    await screen.findByLabelText('Proposed scope description');
    fireEvent.change(screen.getByLabelText('Proposed scope description'), {
      target: { value: 'Updated platform scope' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Run simulation/i }));

    await waitFor(() => expect(simulateScopeChange).toHaveBeenCalled());
    expect(vi.mocked(simulateScopeChange).mock.calls[0][0]).toEqual({
      scope_text: 'Updated platform scope',
      in_scope: ['admin console'],
      out_of_scope: ['finance'],
    });
    expect(screen.getByText('payments')).toBeTruthy();
  });

  it('renders validation errors and keeps Apply disabled', async () => {
    vi.mocked(simulateScopeChange).mockResolvedValue(invalidResult());
    render(<ScopeSandbox />);

    await screen.findByLabelText('Proposed scope description');
    fireEvent.click(screen.getByRole('button', { name: /Run simulation/i }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('blocked');
    expect(alert.textContent).toContain('payments');
    expect(screen.getByRole('button', { name: 'Apply' }).getAttribute('disabled')).not.toBe(null);
  });

  it('keeps Apply disabled before a successful simulation', async () => {
    render(<ScopeSandbox />);

    await screen.findByLabelText('Proposed scope description');
    expect(screen.getByRole('button', { name: 'Apply' }).getAttribute('disabled')).not.toBe(null);
  });

  it('applies a successful simulation after confirmation', async () => {
    vi.mocked(simulateScopeChange).mockResolvedValue(stagedResult());
    vi.mocked(applyScopeSimulation).mockResolvedValue({
      ...stagedResult(),
      status: 'applied',
      applied_version: 4,
      applied_at: 't2',
      audit_ref: 'audit-1',
    });

    render(<ScopeSandbox />);

    await screen.findByLabelText('Proposed scope description');
    fireEvent.click(screen.getByRole('button', { name: /Run simulation/i }));

    await screen.findByText('payments');
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.getByText('Apply this scope change?')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));

    await waitFor(() => expect(applyScopeSimulation).toHaveBeenCalledWith('sim-1'));
    expect(screen.getByText(/audit-1/)).toBeTruthy();
    expect(screen.getAllByText('Applied').length).toBeGreaterThan(0);
  });
});
