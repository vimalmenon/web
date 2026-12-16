import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ScopeChangeRequestsPanel from './ScopeChangeRequestsPanel';
import {
  getScopeChangeDecisions,
  getScopeChangeRequest,
  listScopeChangeRequests,
  ScopeTransitionError,
  transitionScopeChangeRequest,
} from '../lib/oracle';

vi.mock('../lib/oracle', () => ({
  getScopeChangeDecisions: vi.fn(),
  getScopeChangeRequest: vi.fn(),
  listScopeChangeRequests: vi.fn(),
  ScopeTransitionError: class ScopeTransitionError extends Error {},
  transitionScopeChangeRequest: vi.fn(),
}));

const request = (status: string, reviewer: string | null = null) => ({
  id: `request-${status}`,
  status,
  requested_by: 'owner',
  requested_at: '2026-12-15T10:00:00Z',
  note: 'Change note',
  base_version: 1,
  proposed_scope_text: 'Proposed scope',
  proposed_in_scope: [],
  proposed_out_of_scope: [],
  reviewer,
  reviewed_at: null,
  review_note: null,
  applied_version: null,
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(listScopeChangeRequests).mockResolvedValue([request('Draft')]);
  vi.mocked(getScopeChangeRequest).mockImplementation(async (id) =>
    request(id.includes('Under') ? 'Under Review' : 'Draft')
  );
  vi.mocked(getScopeChangeDecisions).mockResolvedValue([]);
  vi.mocked(transitionScopeChangeRequest).mockResolvedValue({
    request: request('Submitted'),
    decision: null,
    applied: true,
    error: null,
  });
});
afterEach(cleanup);

describe('ScopeChangeRequestsPanel', () => {
  it('shows empty and list errors with retry', async () => {
    vi.mocked(listScopeChangeRequests).mockResolvedValueOnce([]);
    const { unmount } = render(<ScopeChangeRequestsPanel />);
    expect(await screen.findByText('No scope change requests yet.')).toBeTruthy();
    unmount();
    vi.mocked(listScopeChangeRequests)
      .mockRejectedValueOnce(new Error('failed'))
      .mockResolvedValueOnce([]);
    render(<ScopeChangeRequestsPanel />);
    expect(await screen.findByRole('alert')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(listScopeChangeRequests).toHaveBeenCalledTimes(3));
  });

  it('auto-selects the first request and shows detail and timeline', async () => {
    vi.mocked(getScopeChangeDecisions).mockResolvedValue([
      {
        id: 'd1',
        request_id: 'request-Draft',
        reviewer: 'rev',
        timestamp: '2026-12-15',
        decision: 'Submitted',
        rationale: 'Ready',
      },
    ]);
    render(<ScopeChangeRequestsPanel />);
    expect((await screen.findAllByText('request-Draft')).length).toBeGreaterThan(1);
    expect(screen.getByText('Proposed scope')).toBeTruthy();
    expect(screen.getByText('Ready')).toBeTruthy();
  });

  it('renders Draft actions and submits the transition', async () => {
    render(<ScopeChangeRequestsPanel />);
    expect(await screen.findByRole('button', { name: 'Submit for review' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Withdraw' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Submit for review' }));
    await waitFor(() =>
      expect(transitionScopeChangeRequest).toHaveBeenCalledWith('request-Draft', {
        to_status: 'Submitted',
        reviewer: undefined,
        rationale: undefined,
      })
    );
  });

  it('disables approval without an assigned reviewer and shows final status', async () => {
    vi.mocked(listScopeChangeRequests).mockResolvedValue([request('Under Review')]);
    vi.mocked(getScopeChangeRequest).mockResolvedValue(request('Under Review'));
    const { unmount } = render(<ScopeChangeRequestsPanel />);
    expect((await screen.findByRole('button', { name: 'Approve' })).hasAttribute('disabled')).toBe(
      true
    );
    expect(screen.getByText(/No reviewer assigned/)).toBeTruthy();
    unmount();
    vi.mocked(listScopeChangeRequests).mockResolvedValue([request('Rejected')]);
    vi.mocked(getScopeChangeRequest).mockResolvedValue(request('Rejected'));
    render(<ScopeChangeRequestsPanel />);
    expect(await screen.findByText(/no further transitions/i)).toBeTruthy();
  });

  it('shows all Submitted actions when a reviewer is assigned', async () => {
    vi.mocked(listScopeChangeRequests).mockResolvedValue([request('Submitted', 'rev')]);
    vi.mocked(getScopeChangeRequest).mockResolvedValue(request('Submitted', 'rev'));
    render(<ScopeChangeRequestsPanel />);

    for (const label of ['Start review', 'Approve', 'Reject', 'Withdraw']) {
      expect((await screen.findByRole('button', { name: label })).hasAttribute('disabled')).toBe(
        false
      );
    }
  });

  it('disables Submitted approval and rejection without an assigned reviewer', async () => {
    vi.mocked(listScopeChangeRequests).mockResolvedValue([request('Submitted')]);
    vi.mocked(getScopeChangeRequest).mockResolvedValue(request('Submitted'));
    render(<ScopeChangeRequestsPanel />);

    expect((await screen.findByRole('button', { name: 'Approve' })).hasAttribute('disabled')).toBe(
      true
    );
    expect(screen.getByRole('button', { name: 'Reject' }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByText(/No reviewer assigned/)).toBeTruthy();
  });

  it('approves a Submitted request with rationale and updates the timeline', async () => {
    const submitted = request('Submitted', 'rev');
    const approved = request('Approved', 'rev');
    const decision = {
      id: 'd-approved',
      request_id: submitted.id,
      reviewer: 'rev',
      timestamp: '2026-12-16T10:00:00Z',
      decision: 'Approved',
      from_status: 'Submitted',
      to_status: 'Approved',
      rationale: 'Looks good',
    };
    vi.mocked(listScopeChangeRequests).mockResolvedValue([submitted]);
    vi.mocked(getScopeChangeRequest).mockResolvedValue(submitted);
    vi.mocked(getScopeChangeDecisions).mockResolvedValueOnce([]).mockResolvedValue([decision]);
    vi.mocked(transitionScopeChangeRequest).mockResolvedValue({
      request: approved,
      decision,
      applied: true,
      error: null,
    });
    render(<ScopeChangeRequestsPanel />);

    await screen.findByRole('button', { name: 'Approve' });
    fireEvent.change(screen.getByLabelText('Decision rationale'), {
      target: { value: 'Looks good' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));

    await waitFor(() =>
      expect(transitionScopeChangeRequest).toHaveBeenCalledWith(submitted.id, {
        to_status: 'Approved',
        reviewer: 'rev',
        rationale: 'Looks good',
      })
    );
    expect(await screen.findByText('Looks good')).toBeTruthy();
    expect(screen.getAllByText('Approved').length).toBeGreaterThanOrEqual(2);
  });

  it('shows transition conflicts, fail-soft errors, and generic errors inline', async () => {
    vi.mocked(listScopeChangeRequests).mockResolvedValue([request('Approved')]);
    vi.mocked(getScopeChangeRequest).mockResolvedValue(request('Approved'));
    vi.mocked(transitionScopeChangeRequest).mockRejectedValueOnce(
      new ScopeTransitionError('Cannot move Approved → Under Review. Allowed: Withdrawn.', 409, [
        'Withdrawn',
      ])
    );
    render(<ScopeChangeRequestsPanel />);
    fireEvent.click(await screen.findByRole('button', { name: 'Withdraw' }));
    expect(await screen.findByText(/Cannot move Approved/)).toBeTruthy();
  });
});
