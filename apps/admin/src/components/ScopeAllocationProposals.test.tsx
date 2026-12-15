import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ScopeAllocationProposals from './ScopeAllocationProposals';
import {
  applyAllocationProposal,
  listAllocationProposals,
  rejectAllocationProposal,
} from '../lib/oracle';

vi.mock('../lib/oracle', () => ({
  listAllocationProposals: vi.fn(),
  applyAllocationProposal: vi.fn(),
  rejectAllocationProposal: vi.fn(),
}));

const PROPOSAL = {
  id: 'proposal-1',
  status: 'pending',
  proposed: { admin: 25, vimalmenon: 25, completeautomate: 50 },
  current: { admin: 20, vimalmenon: 30, completeautomate: 50 },
  rationale: 'Shift allocation toward Admin based on current signals.',
  signal_snapshot: {
    admin: { open_volume: 8, untouched_count: 2 },
    vimalmenon: { open_volume: 1, untouched_count: 0 },
    completeautomate: { open_volume: 2, untouched_count: 0 },
    unattributed: 3,
  },
  actor: 'oracle',
  created_at: '2026-12-15T12:00:00Z',
  updated_at: null,
};

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(listAllocationProposals).mockResolvedValue([PROPOSAL]);
});

describe('ScopeAllocationProposals', () => {
  it('renders a pending proposal with profile transitions and rationale', async () => {
    render(<ScopeAllocationProposals isAdmin onApplied={vi.fn()} />);

    expect(await screen.findByText('Admin')).toBeTruthy();
    expect(screen.getByText('Vimal Menon')).toBeTruthy();
    expect(screen.getByText('Complete Automate')).toBeTruthy();
    expect(screen.getByText('20 → 25')).toBeTruthy();
    expect(screen.getByText('30 → 25')).toBeTruthy();
    expect(screen.getByText('+5')).toBeTruthy();
    expect(screen.getByText('-5')).toBeTruthy();
    expect(screen.getByText(PROPOSAL.rationale)).toBeTruthy();
  });

  it('applies a proposal and calls onApplied', async () => {
    vi.mocked(applyAllocationProposal).mockResolvedValue(PROPOSAL);
    const onApplied = vi.fn().mockResolvedValue(undefined);

    render(<ScopeAllocationProposals isAdmin onApplied={onApplied} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Apply' }));

    await waitFor(() => {
      expect(screen.queryByText(PROPOSAL.rationale)).toBeFalsy();
      expect(onApplied).toHaveBeenCalled();
    });
  });

  it('shows an apply error and keeps the proposal', async () => {
    vi.mocked(applyAllocationProposal).mockRejectedValue(
      new Error('allocation for vimalmenon may not change by more than 10 points')
    );

    render(<ScopeAllocationProposals isAdmin onApplied={vi.fn()} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Apply' }));

    expect(
      await screen.findByText('allocation for vimalmenon may not change by more than 10 points')
    ).toBeTruthy();
    expect(screen.getByText(PROPOSAL.rationale)).toBeTruthy();
  });

  it('rejects a proposal without applying it', async () => {
    vi.mocked(rejectAllocationProposal).mockResolvedValue(PROPOSAL);

    render(<ScopeAllocationProposals isAdmin onApplied={vi.fn()} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Reject' }));

    await waitFor(() => {
      expect(screen.queryByText(PROPOSAL.rationale)).toBeFalsy();
      expect(applyAllocationProposal).not.toHaveBeenCalled();
    });
  });

  it('shows the empty state', async () => {
    vi.mocked(listAllocationProposals).mockResolvedValue([]);

    render(<ScopeAllocationProposals isAdmin onApplied={vi.fn()} />);

    expect(await screen.findByText('No pending allocation proposals.')).toBeTruthy();
  });

  it('does not fetch or render for non-admins', () => {
    render(<ScopeAllocationProposals isAdmin={false} onApplied={vi.fn()} />);

    expect(listAllocationProposals).not.toHaveBeenCalled();
    expect(screen.queryByText(/Pending allocation proposals/i)).toBeFalsy();
  });
});
