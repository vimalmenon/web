import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AgentDetailSelfImprovement from './AgentDetailSelfImprovement';
import type {
  AgentLesson,
  AgentOutcome,
  AgentSelfImprovementSummary,
} from '../lib/agentSelfImprovement';

afterEach(cleanup);

const summary: AgentSelfImprovementSummary = {
  generated_at: '2026-12-22T12:00:00+00:00',
  history_days: 14,
  lesson_cap: 20,
  agent_count: 1,
  agents: [
    {
      agent_id: 'oracle',
      acceptance_rate: 0.75,
      accepted: 3,
      rejected: 1,
      feedback_total: 4,
      total_outcomes: 5,
      history: [
        {
          date: '2026-12-21',
          accepted: 2,
          rejected: 1,
          feedback_total: 3,
          acceptance_rate: 0.6667,
        },
        { date: '2026-12-22', accepted: 1, rejected: 0, feedback_total: 1, acceptance_rate: 1 },
      ],
      lesson_count: 1,
      retired_lesson_count: 1,
      total_lessons: 2,
      lesson_cap: 20,
      lesson_set_over_cap: false,
      digest_success: true,
      digest_last_status: 'success',
      digest_last_run_at: '2026-12-22T05:00:00+00:00',
      digest_last_success_at: '2026-12-22T05:00:00+00:00',
      digest_last_error: '',
      digest_stale: false,
    },
  ],
  digest_job: {
    last_run_at: '2026-12-22T05:00:00+00:00',
    last_status: 'success',
    last_success_at: '2026-12-22T05:00:00+00:00',
    last_error: '',
    stale: false,
    stale_hours: 30,
  },
  alerts: [],
  errors: [],
};

const lessons: AgentLesson[] = [
  {
    id: 'lesson-1',
    agent_id: 'oracle',
    text: 'Cite the scope decision and evidence first.',
    source_outcome_id: 'out-1',
    evidence: 'Evidence for lesson',
    provenance: { source_outcome_id: 'out-1', evidence: 'Evidence for lesson' },
    created_at: '2026-12-22T08:05:00+00:00',
    hit_count: 3,
    status: 'active',
    retired_at: null,
    scope: 'role',
    scope_id: 'oracle',
    profile_id: '',
    evidence_count: 1,
    version: 1,
    updated_at: '2026-12-22T08:05:00+00:00',
    approvals: [],
    history: [],
  },
  {
    id: 'lesson-2',
    agent_id: 'oracle',
    text: 'Avoid re-litigating retired decisions.',
    source_outcome_id: 'out-2',
    evidence: 'Old evidence',
    provenance: { source_outcome_id: 'out-2', evidence: 'Old evidence' },
    created_at: '2026-12-21T08:05:00+00:00',
    hit_count: 1,
    status: 'retired',
    retired_at: '2026-12-22T08:10:00+00:00',
    scope: 'role',
    scope_id: 'oracle',
    profile_id: '',
    evidence_count: 1,
    version: 2,
    updated_at: '2026-12-22T08:10:00+00:00',
    approvals: [],
    history: [],
  },
];

const outcomes: AgentOutcome[] = [
  {
    id: 'out-1',
    agent_id: 'oracle',
    source: 'COM-1011',
    signal: 'accepted',
    story_id: 'COM-1011',
    timestamp: '2026-12-22T08:00:00+00:00',
    evidence: 'Scope decision accepted by reviewer',
    evidence_url: 'https://admin.completeautomate.com/stories/COM-1011',
    evidence_links: ['https://admin.completeautomate.com/stories/COM-1011'],
    details: {},
  },
  {
    id: 'out-2',
    agent_id: 'oracle',
    source: 'COM-1012',
    signal: 'rejected',
    story_id: null,
    timestamp: '2026-12-21T08:00:00+00:00',
    evidence: 'Proposal dismissed during review',
    evidence_url: null,
    evidence_links: [],
    details: {},
  },
];

function renderPanel(
  overrides: Partial<React.ComponentProps<typeof AgentDetailSelfImprovement>> = {}
) {
  return render(
    <AgentDetailSelfImprovement
      agentId="oracle"
      loadSummary={vi.fn().mockResolvedValue(summary)}
      loadOutcomes={vi.fn().mockResolvedValue(outcomes)}
      loadLessons={vi.fn().mockResolvedValue(lessons)}
      retireLesson={vi.fn()}
      {...overrides}
    />
  );
}

describe('AgentDetailSelfImprovement', () => {
  it('loads data and renders lesson count, acceptance trend, outcomes with evidence links and retire controls', async () => {
    renderPanel();

    expect(screen.getByText('Loading self-improvement data')).toBeTruthy();
    expect(await screen.findByText('Self-improvement')).toBeTruthy();
    expect(screen.getByText('1')).toBeTruthy();
    expect(screen.getByText('of 20 cap')).toBeTruthy();
    expect(screen.getByText('75%')).toBeTruthy();
    expect(screen.getByText('3 accepted · 1 rejected')).toBeTruthy();
    expect(
      screen.getByText('Digest status: success · last success', { exact: false })
    ).toBeTruthy();

    const trend = screen.getByRole('list', { name: 'Acceptance-rate trend' });
    expect(within(trend).getByText('2026-12-21')).toBeTruthy();
    expect(within(trend).getByText('67% (2 accepted · 1 rejected)')).toBeTruthy();
    expect(within(trend).getByText('2026-12-22')).toBeTruthy();

    const lessonList = screen.getByRole('list', { name: 'Agent lessons' });
    expect(
      within(lessonList).getByText('Cite the scope decision and evidence first.')
    ).toBeTruthy();
    expect(within(lessonList).getByText('Avoid re-litigating retired decisions.')).toBeTruthy();
    expect(within(lessonList).getAllByText('active').length).toBeGreaterThan(0);
    expect(within(lessonList).getAllByText('retired').length).toBeGreaterThan(0);
    expect(within(lessonList).getByRole('button', { name: 'Retire lesson lesson-1' })).toBeTruthy();
    expect(within(lessonList).queryByRole('button', { name: 'Retire lesson lesson-2' })).toBeNull();

    const outcomeList = screen.getByRole('list', { name: 'Recent agent outcomes' });
    expect(within(outcomeList).getByText('accepted')).toBeTruthy();
    expect(within(outcomeList).getByText('rejected')).toBeTruthy();
    expect(within(outcomeList).getByText('Scope decision accepted by reviewer')).toBeTruthy();
    const link = within(outcomeList).getByRole('link', { name: 'Evidence link 1' });
    expect(link.getAttribute('href')).toBe('https://admin.completeautomate.com/stories/COM-1011');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.className).toContain('min-h-11');
    expect(link.className).toContain('focus-visible:outline');
  });

  it('retires an active lesson and updates the UI', async () => {
    const retireLesson = vi.fn().mockResolvedValue({
      ...lessons[0],
      status: 'retired',
      retired_at: '2026-12-22T12:00:00+00:00',
      version: 2,
    });
    renderPanel({ retireLesson });

    const button = await screen.findByRole('button', { name: 'Retire lesson lesson-1' });
    await userEvent.click(button);

    await waitFor(() => expect(retireLesson).toHaveBeenCalledWith('oracle', 'lesson-1'));
    const lessonList = screen.getByRole('list', { name: 'Agent lessons' });
    await waitFor(() =>
      expect(
        within(lessonList).queryByRole('button', { name: 'Retire lesson lesson-1' })
      ).toBeNull()
    );
    expect(within(lessonList).getAllByText('retired').length).toBe(2);
  });

  it('shows a retire failure as an alert and keeps the lesson active', async () => {
    const retireLesson = vi.fn().mockRejectedValue(new Error('Unable to retire lesson (502)'));
    renderPanel({ retireLesson });

    await userEvent.click(await screen.findByRole('button', { name: 'Retire lesson lesson-1' }));

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Unable to retire lesson (502)'
    );
    expect(screen.getByRole('button', { name: 'Retire lesson lesson-1' })).toBeTruthy();
  });

  it('shows explicit empty states when there are no lessons or outcomes', async () => {
    renderPanel({
      loadSummary: vi.fn().mockResolvedValue({ ...summary, agents: [] }),
      loadOutcomes: vi.fn().mockResolvedValue([]),
      loadLessons: vi.fn().mockResolvedValue([]),
    });

    expect(await screen.findByText('No lessons recorded for this agent yet.')).toBeTruthy();
    expect(screen.getByText('No recent outcomes for this agent yet.')).toBeTruthy();
    expect(screen.getByText('No acceptance-rate history yet.')).toBeTruthy();
    expect(screen.getByText('No verdict data')).toBeTruthy();
  });

  it('shows an error with retry that reloads the data', async () => {
    const loadSummary = vi
      .fn()
      .mockRejectedValueOnce(new Error('Unable to load agent self-improvement summary (502)'))
      .mockResolvedValue(summary);
    renderPanel({ loadSummary });

    expect(
      await screen.findByText('Unable to load agent self-improvement summary (502)')
    ).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(loadSummary).toHaveBeenCalledTimes(2));
    expect(await screen.findByText('75%')).toBeTruthy();
  });

  it('has explicit aria-label on the Refresh button for accessibility', async () => {
    renderPanel();
    const refreshButton = await screen.findByRole('button', {
      name: 'Refresh self-improvement data',
    });
    expect(refreshButton.getAttribute('aria-label')).toBe('Refresh self-improvement data');
  });

  it('passes consolidated vitest summary through to the outcomes panel', async () => {
    const vitest_summary = {
      passed: true,
      exitStatus: 0,
      suites: [
        {
          file: 'src/compliance-tests/complianceBadge.test.tsx',
          status: 'passed' as const,
          tests: '10 passed',
        },
      ],
    };
    renderPanel({ loadSummary: vi.fn().mockResolvedValue({ ...summary, vitest_summary }) });

    expect(await screen.findByText('Consolidated vitest summary')).toBeTruthy();
    expect(screen.getByText('Overall: PASS')).toBeTruthy();
    expect(screen.getByText('Exit status: 0')).toBeTruthy();
    expect(screen.getByText('src/compliance-tests/complianceBadge.test.tsx')).toBeTruthy();
    expect(screen.getByText('Passed')).toBeTruthy();
    expect(screen.getByText('Scope decision accepted by reviewer')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Evidence link 1' })).toBeTruthy();
  });

  it('renders no consolidated vitest summary when none is supplied', async () => {
    renderPanel();

    expect(await screen.findByText('Self-improvement')).toBeTruthy();
    expect(screen.queryByText('Consolidated vitest summary')).toBeNull();
  });

  it('does not render any raw ISO 8601 timestamps in the self-improvement output (COM-98)', async () => {
    const { container } = renderPanel();
    expect(await screen.findByText('Self-improvement')).toBeTruthy();
    await waitFor(() => expect(screen.getByText('75%')).toBeTruthy());

    const rendered = container.textContent ?? '';
    expect(rendered).not.toMatch(/\d{4}-\d{2}-\d{2}T/);
  });
});
