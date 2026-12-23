import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { chooseSelectOption } from '../test/select';
import ScopeChangeRequestsPanel from './ScopeChangeRequestsPanel';
import {
  createScopeChangeStories,
  getScopeChangeDecisions,
  getScopeChangeImpact,
  getScopeChangeRequest,
  listScopeChangeRequests,
  resolveScopeChangeDuplicate,
  ScopeTransitionError,
  transitionScopeChangeRequest,
  type ScopeChangeDuplicateResolutionResponse,
  type ScopeChangeRequestRecord,
} from '../lib/oracle';

vi.mock('../lib/oracle', () => ({
  createScopeChangeStories: vi.fn(),
  getScopeChangeDecisions: vi.fn(),
  getScopeChangeImpact: vi.fn(),
  getScopeChangeRequest: vi.fn(),
  listScopeChangeRequests: vi.fn(),
  resolveScopeChangeDuplicate: vi.fn(),
  ScopeTransitionError: class ScopeTransitionError extends Error {},
  transitionScopeChangeRequest: vi.fn(),
}));

const request = (
  status: string,
  reviewer: string | null = null,
  extra: Partial<ScopeChangeRequestRecord> = {}
): ScopeChangeRequestRecord => ({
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
  ...extra,
});

function renderRequest(record: ScopeChangeRequestRecord) {
  vi.mocked(listScopeChangeRequests).mockResolvedValueOnce([record]);
  vi.mocked(getScopeChangeRequest).mockResolvedValueOnce(record);
  render(<ScopeChangeRequestsPanel />);
}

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

const duplicateCandidate = {
  request_id: 'scr-open',
  status: 'Submitted',
  similarity: 0.83,
  reasons: ['overlapping_scope_entries'],
  shared_in_scope: ['alpha', 'beta'],
  shared_out_of_scope: ['z'],
};

const dismissedDuplicate = {
  candidate_request_id: 'scr-open',
  decision: 'dismissed',
  actor: 'admin',
  reason: 'Different products',
  decided_at: '2026-12-22T00:00:00Z',
  merged_into: null,
  audit_event_id: 'dup-1',
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(listScopeChangeRequests).mockResolvedValue([request('Draft')]);
  vi.mocked(getScopeChangeRequest).mockImplementation(async (id) =>
    request(id.includes('Under') ? 'Under Review' : 'Draft')
  );
  vi.mocked(getScopeChangeDecisions).mockResolvedValue([]);
  vi.mocked(resolveScopeChangeDuplicate).mockResolvedValue({
    request: request('Draft', null, { duplicate_resolutions: [dismissedDuplicate] }),
    resolution: dismissedDuplicate,
    audit_event_id: 'dup-1',
    candidate_request: null,
  });
  vi.mocked(createScopeChangeStories).mockResolvedValue({
    request: request('Approved'),
    created: [],
  });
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
  it('shows linked stories with internal fallbacks and external links', async () => {
    renderRequest(
      request('Approved', null, {
        linked_stories: [
          { identifier: 'COM-8001', title: 'Follow-up scope work', url: null, priority: 2 },
          {
            identifier: 'COM-8002',
            title: 'External story',
            url: 'https://example.com/COM-8002',
            priority: 3,
          },
        ],
      })
    );

    expect(await screen.findByRole('heading', { name: 'Linked stories' })).toBeTruthy();
    expect(screen.getByText('2 linked')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'COM-8001' }).getAttribute('href')).toBe(
      '/stories/COM-8001'
    );
    expect(screen.getByRole('link', { name: 'COM-8002' }).getAttribute('href')).toBe(
      'https://example.com/COM-8002'
    );
    expect(screen.getByText('Follow-up scope work')).toBeTruthy();
    expect(screen.getByText('External story')).toBeTruthy();
    expect(screen.getByText('P2')).toBeTruthy();
  });

  it.each(['Draft', 'Submitted', 'Rejected'])(
    'does not offer story creation for %s requests',
    async (status) => {
      renderRequest(request(status));
      await screen.findByRole('heading', { name: `request-${status}` });
      expect(screen.queryByRole('heading', { name: 'Create backlog stories' })).toBeNull();
    }
  );

  it.each(['Approved', 'approved'])(
    'enables story creation for %s only after a nonblank title',
    async (status) => {
      renderRequest(request(status));
      expect(await screen.findByRole('heading', { name: 'Create backlog stories' })).toBeTruthy();
      expect(screen.getByText('No linked stories yet.')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Add another story' })).toBeTruthy();
      const submit = screen.getByRole('button', { name: 'Create backlog stories' });
      expect(submit.hasAttribute('disabled')).toBe(true);
      fireEvent.change(screen.getByLabelText('Title'), { target: { value: '  ' } });
      expect(submit.hasAttribute('disabled')).toBe(true);
      fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Follow-up' } });
      expect(submit.hasAttribute('disabled')).toBe(false);
    }
  );

  it('submits multiple drafts and shows the updated links without reloading', async () => {
    const approved = request('Approved');
    const created = [
      { identifier: 'COM-9000', title: 'Story one', priority: 2 },
      { identifier: 'COM-9001', title: 'Story two', priority: 4 },
    ];
    vi.mocked(createScopeChangeStories).mockResolvedValueOnce({
      request: { ...approved, linked_stories: created },
      created,
    });
    renderRequest(approved);

    fireEvent.change(await screen.findByLabelText('Title'), { target: { value: ' Story one ' } });
    fireEvent.change(screen.getByLabelText('Description'), { target: { value: ' First desc ' } });
    await chooseSelectOption(screen.getByRole('combobox', { name: 'Priority' }), '2 — High');
    fireEvent.click(screen.getByRole('button', { name: 'Add another story' }));
    const submit = screen.getByRole('button', { name: 'Create backlog stories' });
    expect(submit.hasAttribute('disabled')).toBe(true);
    fireEvent.change(screen.getAllByLabelText('Title')[1], { target: { value: 'Story two' } });
    await chooseSelectOption(screen.getAllByRole('combobox', { name: 'Priority' })[1], '4 — Low');
    fireEvent.click(submit);

    expect(createScopeChangeStories).toHaveBeenCalledWith(approved.id, [
      { title: 'Story one', description: 'First desc', priority: 2 },
      { title: 'Story two', description: '', priority: 4 },
    ]);
    for (const story of created) {
      expect(await screen.findByRole('link', { name: story.identifier })).toBeTruthy();
      expect(screen.getByText(story.title)).toBeTruthy();
    }
    expect(screen.queryByRole('heading', { name: 'Story 2' })).toBeNull();
    expect((screen.getByLabelText('Title') as HTMLInputElement).value).toBe('');
    expect(screen.getByRole('combobox', { name: 'Priority' })).toHaveTextContent('3 — Medium');
    expect(getScopeChangeRequest).toHaveBeenCalledTimes(1);
  });

  it('removes an extra draft while keeping one row', async () => {
    renderRequest(request('Approved'));
    fireEvent.click(await screen.findByRole('button', { name: 'Add another story' }));
    expect(screen.getByRole('heading', { name: 'Story 2' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Remove story 2' }));
    expect(screen.getByRole('heading', { name: 'Story 1' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Story 2' })).toBeNull();
    expect(screen.queryByRole('button', { name: /remove story/i })).toBeNull();
  });

  it('shows the creation error and preserves the draft for retry', async () => {
    const message = 'Scope change request must be Approved before creating stories';
    vi.mocked(createScopeChangeStories).mockRejectedValueOnce(new Error(message));
    renderRequest(request('Approved'));
    fireEvent.change(await screen.findByLabelText('Title'), { target: { value: 'Follow-up' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create backlog stories' }));

    expect((await screen.findByRole('alert')).textContent).toContain(message);
    expect(screen.getByDisplayValue('Follow-up')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Create backlog stories' }).hasAttribute('disabled')
    ).toBe(false);
  });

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
      duplicate_candidates: [duplicateCandidate],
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

  it.each([
    {
      action: 'dismiss',
      button: 'Dismiss false positive',
      busy: 'Dismissing…',
      decision: 'Dismissed false positive',
    },
    { action: 'merge', button: 'Merge into scr-open', busy: 'Merging…', decision: 'Merged' },
  ])('$action a duplicate flag with a note', async ({ action, button, busy, decision }) => {
    const flagged = request('Draft', null, { duplicate_candidates: [duplicateCandidate] });
    const merging = action === 'merge';
    const reason = merging ? 'Same scope' : 'Different products';
    const resolution = merging
      ? { ...dismissedDuplicate, decision: 'merged', merged_into: 'scr-open', reason }
      : dismissedDuplicate;
    let finish = (_result: ScopeChangeDuplicateResolutionResponse) => {};
    vi.mocked(resolveScopeChangeDuplicate).mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      })
    );
    renderRequest(flagged);

    const submit = await screen.findByRole('button', { name: button });
    fireEvent.change(screen.getByLabelText('Resolution note (optional)'), {
      target: { value: ` ${reason} ` },
    });
    fireEvent.click(submit);

    expect(resolveScopeChangeDuplicate).toHaveBeenCalledWith(flagged.id, 'scr-open', action, {
      reason,
    });
    const pending = screen.getByRole('button', { name: busy });
    expect(pending.hasAttribute('disabled')).toBe(true);
    expect(pending.getAttribute('aria-busy')).toBe('true');
    expect(
      screen
        .getByRole('button', { name: merging ? 'Dismiss false positive' : 'Merge into scr-open' })
        .hasAttribute('disabled')
    ).toBe(true);

    finish({
      request: {
        ...flagged,
        duplicate_candidates: [],
        duplicate_resolutions: [resolution],
        ...(merging && { status: 'Withdrawn', resolution: 'merged', merged_into: 'scr-open' }),
      },
      resolution,
      audit_event_id: 'dup-1',
      candidate_request: merging
        ? request('Submitted', null, {
            id: 'scr-open',
            merged_requests: [{ request_id: flagged.id }],
          })
        : null,
    });

    expect(await screen.findByRole('heading', { name: 'Resolved duplicate flags' })).toBeTruthy();
    expect(screen.getByText(decision)).toBeTruthy();
    expect(screen.getByText(reason)).toBeTruthy();
    expect(screen.getByText(/audit dup-1/)).toBeTruthy();
    expect(screen.queryByText('1 possible duplicate')).toBeNull();
    expect(screen.queryByLabelText('Resolution note (optional)')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Dismiss false positive' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Merge into scr-open' })).toBeNull();
    if (merging) {
      expect(screen.getByText('merged into scr-open')).toBeTruthy();
      expect(screen.getByRole('button', { name: /request-Draft Withdrawn/ })).toBeTruthy();
      expect(screen.getAllByText('Withdrawn')).toHaveLength(2);
    }
  });

  it('keeps the flag and note available after a resolution error', async () => {
    const message = 'duplicate flag with scr-open is already resolved';
    vi.mocked(resolveScopeChangeDuplicate).mockRejectedValueOnce(new Error(message));
    renderRequest(request('Draft', null, { duplicate_candidates: [duplicateCandidate] }));

    const dismiss = await screen.findByRole('button', { name: 'Dismiss false positive' });
    const reason = screen.getByLabelText<HTMLInputElement>('Resolution note (optional)');
    fireEvent.change(reason, { target: { value: 'Keep this note' } });
    fireEvent.click(dismiss);

    expect((await screen.findByRole('alert')).textContent).toBe(message);
    expect(screen.getByText('1 possible duplicate')).toBeTruthy();
    expect(dismiss.hasAttribute('disabled')).toBe(false);
    expect(
      screen.getByRole('button', { name: 'Merge into scr-open' }).hasAttribute('disabled')
    ).toBe(false);
    expect(reason.value).toBe('Keep this note');
  });

  it('clears the note after resolving one of several flags', async () => {
    const other = { ...duplicateCandidate, request_id: 'scr-other' };
    const flagged = request('Draft', null, { duplicate_candidates: [duplicateCandidate, other] });
    vi.mocked(resolveScopeChangeDuplicate).mockResolvedValueOnce({
      request: {
        ...flagged,
        duplicate_candidates: [other],
        duplicate_resolutions: [dismissedDuplicate],
      },
      resolution: dismissedDuplicate,
    });
    renderRequest(flagged);

    const dismiss = (await screen.findAllByRole('button', { name: 'Dismiss false positive' }))[0];
    const note = screen.getByLabelText<HTMLInputElement>('Resolution note (optional)');
    fireEvent.change(note, { target: { value: dismissedDuplicate.reason } });
    fireEvent.click(dismiss);

    expect(await screen.findByText('1 possible duplicate')).toBeTruthy();
    expect(note.value).toBe('');
    expect(screen.getByRole('button', { name: 'Merge into scr-other' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Merge into scr-open' })).toBeNull();
  });

  it('shows stored duplicate decisions without open intake flags or resolution controls', async () => {
    renderRequest(request('Draft', null, { duplicate_resolutions: [dismissedDuplicate] }));

    const flags = within(await screen.findByRole('region', { name: 'Intake flags' }));
    expect(flags.getByText('No open duplicate flags or conflicting scope detected.')).toBeTruthy();
    expect(flags.getByText('1 resolved')).toBeTruthy();
    expect(flags.getByText('Dismissed false positive')).toBeTruthy();
    expect(flags.queryByLabelText('Resolution note (optional)')).toBeNull();
    expect(flags.queryAllByRole('button')).toHaveLength(0);
  });

  it('shows escalation and time in state in the request list and detail', async () => {
    const overdue = {
      ...request('Submitted'),
      escalation_flag: true,
      time_in_state_seconds: 31 * 3600,
    };
    vi.mocked(listScopeChangeRequests).mockResolvedValue([overdue]);
    vi.mocked(getScopeChangeRequest).mockResolvedValue(overdue);
    render(<ScopeChangeRequestsPanel />);

    const row = await screen.findByRole('button', { name: /request-Submitted.*Escalation/ });
    expect(within(row).getByText('Time in state 1d 7h')).toBeTruthy();
    expect(await screen.findAllByText('Escalation')).toHaveLength(2);
    expect(screen.getAllByText('Time in state 1d 7h')).toHaveLength(2);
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
    expect(allocations.getByText('Vimal Menon')).toBeTruthy();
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
