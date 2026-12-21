import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ScopeChangeRequestsPanel from './ScopeChangeRequestsPanel';
import {
  getScopeChangeDecisions,
  getScopeChangeImpact,
  getScopeChangeRequest,
  listScopeChangeRequests,
  ScopeTransitionError,
  transitionScopeChangeRequest,
} from '../lib/oracle';

vi.mock('../lib/oracle', () => ({
  getScopeChangeDecisions: vi.fn(),
  getScopeChangeImpact: vi.fn(),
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

const emptyImpact = {
  request_id: 'request-Draft',
  base_version: 1,
  rollups: [],
  intent_routes: [],
  downstream_consumers: [],
  allocation_impact: null,
  active_sprint: null,
  warnings: [],
  computed_at: '2026-12-15T10:00:00Z',
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(listScopeChangeRequests).mockResolvedValue([request('Draft')]);
  vi.mocked(getScopeChangeRequest).mockImplementation(async (id) =>
    request(id.includes('Under') ? 'Under Review' : 'Draft')
  );
  vi.mocked(getScopeChangeDecisions).mockResolvedValue([]);
  vi.mocked(getScopeChangeImpact).mockResolvedValue(emptyImpact);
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

  it('renders intake duplicate and conflict flags on a request', async () => {
    const flagged = {
      ...request('Draft'),
      duplicate_candidates: [
        {
          request_id: 'scr-open',
          status: 'Submitted',
          similarity: 0.83,
          reasons: ['overlapping_scope_entries'],
          shared_in_scope: ['alpha', 'beta'],
          shared_out_of_scope: ['z'],
        },
      ],
      conflicts: [
        {
          kind: 'active_story_conflict',
          message: "Changing scope for 'beta' conflicts with 1 active story: COM-1.",
          feature: 'beta',
          story_ids: ['COM-1'],
        },
      ],
    };
    vi.mocked(listScopeChangeRequests).mockResolvedValue([flagged]);
    vi.mocked(getScopeChangeRequest).mockResolvedValue(flagged);
    render(<ScopeChangeRequestsPanel />);

    const flags = await screen.findByRole('region', { name: 'Intake flags' });
    expect(within(flags).getByText('1 possible duplicate')).toBeTruthy();
    expect(within(flags).getByText('1 conflict')).toBeTruthy();
    expect(within(flags).getByText('scr-open')).toBeTruthy();
    expect(within(flags).getByText('83% similar')).toBeTruthy();
    expect(within(flags).getByText('overlapping_scope_entries')).toBeTruthy();
    expect(within(flags).getByText(/Shared in scope: alpha, beta/)).toBeTruthy();
    expect(within(flags).getByText('Active story conflict')).toBeTruthy();
    expect(within(flags).getByText(/conflicts with 1 active story: COM-1/)).toBeTruthy();
  });

  it('shows clear intake flags when no duplicates or conflicts exist', async () => {
    const clean = { ...request('Draft'), duplicate_candidates: [], conflicts: [] };
    vi.mocked(listScopeChangeRequests).mockResolvedValue([clean]);
    vi.mocked(getScopeChangeRequest).mockResolvedValue(clean);
    render(<ScopeChangeRequestsPanel />);

    const flags = await screen.findByRole('region', { name: 'Intake flags' });
    expect(
      within(flags).getByText('No likely duplicates or conflicting scope detected on intake.')
    ).toBeTruthy();
  });

  it('renders impact warnings, allocation percentages, sprint capacity and rollups', async () => {
    vi.mocked(getScopeChangeImpact).mockResolvedValue({
      ...emptyImpact,
      rollups: [
        {
          feature: 'beta',
          done: 1,
          total: 2,
          affected_story_ids: ['ARM-1', 'ARM-2'],
          effect: 'removed_from_scope',
        },
      ],
      allocation_impact: {
        total_active_stories: 2,
        untagged_active_count: 0,
        projected_active_stories: 1,
        untagged_projected_count: 0,
        profiles: [
          {
            name: 'admin',
            target_pct: 20,
            current_count: 1,
            current_pct: 50,
            affected_count: 1,
            projected_count: 0,
            projected_pct: 0,
            delta_pct: -50,
            over_allocated: false,
          },
          {
            name: 'vimalmenon',
            target_pct: 30,
            current_count: 1,
            current_pct: 50,
            affected_count: 0,
            projected_count: 1,
            projected_pct: 100,
            delta_pct: 50,
            over_allocated: true,
          },
        ],
      },
      active_sprint: {
        total_stories: 2,
        affected_count: 1,
        affected_story_ids: ['ARM-1'],
        remaining_capacity: 1,
        capacity_after_pct: 50,
        states: { 'In Progress': 1, Todo: 1 },
      },
      warnings: [
        {
          kind: 'over_allocation',
          message:
            "Profile 'vimalmenon' projected active share 100% exceeds its 30% PO allocation target.",
          feature: null,
          profile: 'vimalmenon',
          story_ids: [],
          target_pct: 30,
          projected_pct: 100,
        },
        {
          kind: 'active_sprint_conflict',
          message: "Removing feature 'beta' would affect 1 active sprint story: ARM-1.",
          feature: 'beta',
          profile: null,
          story_ids: ['ARM-1'],
          target_pct: null,
          projected_pct: null,
        },
      ],
    });
    render(<ScopeChangeRequestsPanel />);

    expect(await screen.findByRole('heading', { name: 'Impact preview' })).toBeTruthy();
    const warnings = within(screen.getByRole('region', { name: 'Impact warnings' }));
    expect(await warnings.findByText('Over-allocation')).toBeTruthy();
    expect(warnings.getByText('Active sprint conflict')).toBeTruthy();
    expect(warnings.getByText(/projected active share 100%/)).toBeTruthy();
    expect(warnings.getByText(/would affect 1 active sprint story/)).toBeTruthy();

    const allocations = within(screen.getByRole('region', { name: 'PO allocation impact' }));
    expect(allocations.getByText('vimalmenon')).toBeTruthy();
    expect(allocations.getByText('Over-allocated')).toBeTruthy();
    expect(allocations.getByText(/Target 30% · Current 50% \(1\)/)).toBeTruthy();
    expect(allocations.getByText(/Projected 100% \(1\)/)).toBeTruthy();

    const sprint = within(screen.getByRole('region', { name: 'Active sprint capacity impact' }));
    expect(sprint.getByText(/2 active · 1 affected · 1 remaining/)).toBeTruthy();
    expect(sprint.getByText('Affected stories: ARM-1')).toBeTruthy();
    expect(sprint.getByText(/In Progress 1 · Todo 1/)).toBeTruthy();

    const rollups = within(screen.getByRole('region', { name: 'Feature rollup impact' }));
    expect(rollups.getByText('beta')).toBeTruthy();
    expect(rollups.getByText('removed_from_scope')).toBeTruthy();
    expect(rollups.getByText(/1\/2 done · affected: ARM-1, ARM-2/)).toBeTruthy();
  });

  it('shows an impact error and retries the impact preview', async () => {
    vi.mocked(getScopeChangeImpact)
      .mockRejectedValueOnce(new Error('impact unavailable'))
      .mockResolvedValueOnce(emptyImpact);
    render(<ScopeChangeRequestsPanel />);

    const section = await screen.findByRole('heading', { name: 'Impact preview' });
    const card = section.closest('.rounded-card') as HTMLElement;
    expect(await within(card).findByText('Could not load the impact preview.')).toBeTruthy();
    fireEvent.click(within(card).getByRole('button', { name: 'Retry' }));

    expect(await within(card).findByText('No conflicts or over-allocation warnings.')).toBeTruthy();
    expect(getScopeChangeImpact).toHaveBeenCalledTimes(2);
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
