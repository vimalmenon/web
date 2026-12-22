import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AgentSelfImprovementPanel from './AgentSelfImprovementPanel';
import type { AgentSelfImprovementSummary } from '../lib/agentSelfImprovement';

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
      lesson_count: 20,
      retired_lesson_count: 1,
      total_lessons: 21,
      lesson_cap: 20,
      lesson_set_over_cap: true,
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
  alerts: [
    {
      kind: 'lesson_set_over_cap',
      agent_id: 'oracle',
      severity: 'critical',
      message: 'Lesson set for oracle has 21 lessons (cap 20)',
      value: 21,
      limit: 20,
    },
  ],
  errors: [],
};

describe('AgentSelfImprovementPanel', () => {
  it('shows loading then acceptance history, lesson counts, digest success and alerts', async () => {
    render(<AgentSelfImprovementPanel loadSummary={() => Promise.resolve(summary)} />);
    expect(screen.getByText('Loading agent self-improvement metrics')).toBeTruthy();
    const table = await screen.findByRole('table');
    expect(within(table).getByText('oracle')).toBeTruthy();
    expect(
      within(table).getByRole('link', { name: 'Open oracle details' }).getAttribute('href')
    ).toBe('/agents/oracle');
    expect(within(table).getByText('75%')).toBeTruthy();
    expect(within(table).getByText('3 accepted · 1 rejected')).toBeTruthy();
    expect(within(table).getByText('20 / 20 active')).toBeTruthy();
    expect(within(table).getByText('Over cap')).toBeTruthy();
    expect(within(table).getByText('success')).toBeTruthy();
    expect(screen.getByText('12-21')).toBeTruthy();
    expect(screen.getByText(/Lesson set for oracle has 21 lessons/)).toBeTruthy();
  });

  it('shows healthy state and empty table when there are no agents', async () => {
    render(
      <AgentSelfImprovementPanel
        loadSummary={() =>
          Promise.resolve({
            ...summary,
            agent_count: 0,
            agents: [],
            alerts: [],
          })
        }
      />
    );
    expect(await screen.findByText('All guardrails healthy')).toBeTruthy();
    expect(screen.getByText('No agent outcomes or lessons recorded yet.')).toBeTruthy();
  });

  it('shows an error with retry that reloads', async () => {
    const load = vi
      .fn()
      .mockRejectedValueOnce(new Error('Unable to load agent self-improvement summary'))
      .mockResolvedValueOnce(summary);
    render(<AgentSelfImprovementPanel loadSummary={load} />);
    expect(await screen.findByText('Unable to load agent self-improvement summary')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
    expect(await screen.findByRole('table')).toBeTruthy();
  });
});
