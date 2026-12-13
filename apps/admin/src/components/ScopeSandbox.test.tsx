import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ScopeSandbox from './ScopeSandbox';
import {
  approveScopeSimulation,
  getOracleScope,
  rejectScopeSimulation,
  simulateScopeChange,
  type SimulationResult,
} from '../lib/oracle';

vi.mock('../lib/oracle', () => ({
  getOracleScope: vi.fn(),
  simulateScopeChange: vi.fn(),
  approveScopeSimulation: vi.fn(),
  rejectScopeSimulation: vi.fn(),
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
      scope_text_unified: '- old\n+ new',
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
    diff_hash: null,
    approver: null,
    approved_at: null,
    rejected_by: null,
    rejected_at: null,
    rejection_reason: null,
    audit: {},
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

  it('runs a simulation and renders the diff markers and feature names', async () => {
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
    expect(screen.getAllByText('Added').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Removed').length).toBeGreaterThan(0);
    expect(screen.getAllByText('admin').length).toBeGreaterThan(0);
    expect(screen.getAllByText('payments').length).toBeGreaterThan(0);
  });

  it('renders validation errors and keeps Approve disabled', async () => {
    vi.mocked(simulateScopeChange).mockResolvedValue(invalidResult());
    render(<ScopeSandbox />);

    await screen.findByLabelText('Proposed scope description');
    fireEvent.click(screen.getByRole('button', { name: /Run simulation/i }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('blocked');
    expect(alert.textContent).toContain('payments');
    expect(screen.getByRole('button', { name: 'Approve' }).getAttribute('disabled')).not.toBe(null);
  });

  it('keeps Approve disabled before a successful simulation', async () => {
    render(<ScopeSandbox />);

    await screen.findByLabelText('Proposed scope description');
    expect(screen.getByRole('button', { name: 'Approve' }).getAttribute('disabled')).not.toBe(null);
  });

  it('approves after confirmation', async () => {
    vi.mocked(simulateScopeChange).mockResolvedValue(stagedResult());
    vi.mocked(approveScopeSimulation).mockResolvedValue({
      ...stagedResult(),
      status: 'applied',
      applied_version: 4,
      applied_at: 't2',
      audit_ref: 'audit-1',
      approver: 'vimal',
      approved_at: 't3',
      diff_hash: 'abc123',
    });

    render(<ScopeSandbox />);

    await screen.findByLabelText('Proposed scope description');
    fireEvent.click(screen.getByRole('button', { name: /Run simulation/i }));

    await screen.findByText('payments');
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    expect(screen.getByText('Approve this scope change?')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));

    await waitFor(() => expect(approveScopeSimulation).toHaveBeenCalledWith('sim-1'));
    expect(screen.getByText('Approved by vimal')).toBeTruthy();
    expect(screen.getByText(/abc123/)).toBeTruthy();
    expect(screen.getAllByText('Applied').length).toBeGreaterThan(0);
  });

  it('rejects with a required reason', async () => {
    vi.mocked(simulateScopeChange).mockResolvedValue(stagedResult());
    vi.mocked(rejectScopeSimulation).mockResolvedValue({
      ...stagedResult(),
      status: 'rejected',
      rejected_by: 'vimal',
      rejected_at: 't4',
      rejection_reason: 'duplicate',
    });

    render(<ScopeSandbox />);

    await screen.findByLabelText('Proposed scope description');
    fireEvent.click(screen.getByRole('button', { name: /Run simulation/i }));

    await screen.findByText('payments');
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm reject' }));

    expect(screen.getByText('A reason is required to reject the change.')).toBeTruthy();
    expect(rejectScopeSimulation).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Rejection reason'), {
      target: { value: 'duplicate' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm reject' }));

    await waitFor(() => expect(rejectScopeSimulation).toHaveBeenCalledWith('sim-1', 'duplicate'));
    expect(screen.getByText('duplicate')).toBeTruthy();
    expect(screen.getByText('Rejected')).toBeTruthy();
  });
});
