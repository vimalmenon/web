import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AgentImprovementTrendsPanel from './AgentImprovementTrendsPanel';
import { useOptionalActiveProfile, type ActiveProfileContextValue } from '../lib/activeProfile';
import type { AgentImprovementTrends } from '../lib/agentImprovementTrends';

vi.mock('../lib/activeProfile', async (importOriginal) => ({
  ...(await importOriginal()),
  useOptionalActiveProfile: vi.fn(),
}));

const useProfile = vi.mocked(useOptionalActiveProfile);

const profileContext: ActiveProfileContextValue = {
  profiles: [
    {
      name: 'completeautomate',
      label: 'Complete Automate',
      scope_text: '',
      in_scope: ['SEO', 'content', 'brand'],
      out_of_scope: [],
    } as unknown as ActiveProfileContextValue['profiles'][number],
  ],
  activeProfile: 'completeautomate',
  serverActiveProfile: 'completeautomate',
  allocations: { admin: 20, vimalmenon: 30, completeautomate: 50 },
  loading: false,
  error: null,
  fallbackNotice: null,
  setActiveProfile: vi.fn(),
  reload: vi.fn(),
};

function makeTrendsItem(agentId = 'seo'): AgentImprovementTrends['items'][number] {
  const isSeo = agentId === 'seo';
  return {
    agent_id: agentId,
    profile: 'completeautomate',
    role_metric: {
      key: isSeo ? 'search_visibility_improvements' : 'code_quality_improvements',
      label: isSeo ? 'Search visibility improvements' : 'Code quality improvements',
      unit: 'improvements',
      value: isSeo ? 4 : 0,
    },
    metrics: {},
    success_rate: isSeo ? 0.75 : null,
    outcome_quality_score: isSeo ? 0.8 : null,
    lessons_applied: isSeo ? 2 : 0,
    objectives_met: isSeo ? 1 : 0,
    objectives_total: isSeo ? 2 : 0,
    objectives: isSeo
      ? [
          { text: 'Improve search visibility', metric: null, source: 'profile', met: true },
          { text: 'Ship content fixes', metric: null, source: 'profile', met: false },
        ]
      : [],
    lessons: isSeo
      ? [
          {
            id: 'l1',
            text: 'Fix duplicate titles first',
            status: 'active',
            created_at: '2026-12-20T10:00:00+00:00',
            retired_at: null,
            hit_count: 3,
          },
          {
            id: 'l2',
            text: 'Retired old lesson',
            status: 'retired',
            created_at: '2026-12-10T10:00:00+00:00',
            retired_at: null,
            hit_count: 0,
          },
        ]
      : [],
    suggestions: isSeo
      ? [
          {
            id: 's1',
            source: 'COM-50',
            signal: 'accepted',
            timestamp: '2026-12-24T10:00:00+00:00',
            evidence: 'Updated meta description',
          },
        ]
      : [],
    suggestion_count: isSeo ? 3 : 0,
    buckets: [
      {
        label: '2026-W51',
        start: '2026-12-14T00:00:00+00:00',
        end: '2026-12-21T00:00:00+00:00',
        accepted: 1,
        rejected: 1,
        correct: 0,
        incorrect: 0,
        feedback_total: 2,
        success_total: 2,
        success_rate: 0.5,
        outcome_quality_score: 0.5,
        suggestions_made: 1,
        suggestions_cumulative: 1,
        lessons_learned: 1,
        lessons_cumulative: 1,
        objectives_met: 0,
      },
      {
        label: '2026-W52',
        start: '2026-12-21T00:00:00+00:00',
        end: '2026-12-28T00:00:00+00:00',
        accepted: 3,
        rejected: 0,
        correct: 0,
        incorrect: 0,
        feedback_total: 3,
        success_total: 3,
        success_rate: 1,
        outcome_quality_score: 1,
        suggestions_made: 2,
        suggestions_cumulative: 3,
        lessons_learned: 0,
        lessons_cumulative: 1,
        objectives_met: 1,
      },
    ],
  };
}

function makeTrends(agentId = 'seo'): AgentImprovementTrends {
  return {
    generated_at: '2026-12-25T12:00:00+00:00',
    range: 'weeks',
    bucket_unit: 'week',
    period_count: 2,
    profile: 'completeautomate',
    enabled_agents: [agentId],
    agent_count: 2,
    total: 2,
    items: [makeTrendsItem(agentId), makeTrendsItem('code-analyst')],
    errors: [],
  };
}

beforeEach(() => {
  useProfile.mockReturnValue(profileContext);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('AgentImprovementTrendsPanel', () => {
  it('shows loading then per-agent trends, lessons, objectives and suggestions for the profile', async () => {
    const loadTrends = vi.fn().mockResolvedValue(makeTrends());
    render(<AgentImprovementTrendsPanel loadTrends={loadTrends} />);

    expect(screen.getByText('Loading agent improvement trends')).toBeTruthy();
    expect(await screen.findByText('Agent self-improvement over time')).toBeTruthy();
    expect(screen.getAllByText('Complete Automate').length).toBeGreaterThan(0);
    expect(screen.getByText('1 of 2 agents')).toBeTruthy();
    expect(loadTrends).toHaveBeenCalledWith({
      range: 'weeks',
      profile: 'completeautomate',
    });

    // code-analyst is not in completeautomate's in_scope
    expect(screen.queryByText('code-analyst')).toBeNull();
    expect(
      screen.getByRole('img', { name: /Success rate and quality score trend for seo/ })
    ).toBeTruthy();
    expect(
      screen.getByRole('img', { name: /Suggestions made and lessons learned per period/ })
    ).toBeTruthy();
    expect(screen.getByText('Search visibility improvements: 4 improvements')).toBeTruthy();
    expect(screen.getByText('1 active · 1 retired · 2 applied')).toBeTruthy();
    expect(screen.getByText('Fix duplicate titles first')).toBeTruthy();
    expect(screen.getByText('1 / 2 objectives met')).toBeTruthy();
    expect(screen.getByText('Improve search visibility')).toBeTruthy();
    expect(screen.getByText('3 recorded outcomes')).toBeTruthy();
    expect(screen.getByText('Updated meta description')).toBeTruthy();
    expect(screen.getAllByText(/75%/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/80%/).length).toBeGreaterThan(0);
  });

  it('reloads when the user switches the trend range', async () => {
    const loadTrends = vi
      .fn()
      .mockResolvedValue({ ...makeTrends(), range: 'days', bucket_unit: 'day' });
    render(<AgentImprovementTrendsPanel loadTrends={loadTrends} />);
    await screen.findByText('Agent self-improvement over time');

    await userEvent.click(screen.getByRole('tab', { name: 'Days (14)' }));
    await waitFor(() =>
      expect(loadTrends).toHaveBeenLastCalledWith({
        range: 'days',
        profile: 'completeautomate',
      })
    );
    await userEvent.click(screen.getByRole('tab', { name: 'Months (12)' }));
    await waitFor(() =>
      expect(loadTrends).toHaveBeenLastCalledWith({
        range: 'months',
        profile: 'completeautomate',
      })
    );
  });

  it('shows an empty state when no agents are enabled for the profile', async () => {
    const loadTrends = vi.fn().mockResolvedValue({
      ...makeTrends(),
      items: [makeTrendsItem('code-analyst')],
      agent_count: 1,
      total: 1,
    });
    render(<AgentImprovementTrendsPanel loadTrends={loadTrends} />);
    expect(
      await screen.findByText(/No agents are enabled for the Complete Automate profile/)
    ).toBeTruthy();
  });

  it('shows partial data errors and error retry reloads', async () => {
    const loadTrends = vi
      .fn()
      .mockRejectedValueOnce(new Error('Unable to load agent improvement trends (502)'))
      .mockResolvedValue({ ...makeTrends(), errors: ['lessons unavailable'] });
    render(<AgentImprovementTrendsPanel loadTrends={loadTrends} />);
    expect(await screen.findByText('Unable to load agent improvement trends (502)')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(loadTrends).toHaveBeenCalledTimes(2));
    expect(await screen.findByText(/Partial data: lessons unavailable/)).toBeTruthy();

    await userEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await waitFor(() => expect(loadTrends).toHaveBeenCalledTimes(3));
  });

  it('falls back to default profile when there is no provider', async () => {
    useProfile.mockReturnValue(null);
    const loadTrends = vi.fn().mockResolvedValue({ ...makeTrends(), items: [] });
    render(<AgentImprovementTrendsPanel loadTrends={loadTrends} />);
    await screen.findByText('Agent self-improvement over time');
    expect(loadTrends).toHaveBeenCalledWith({ range: 'weeks', profile: 'admin' });
    expect(screen.getByText(/No agents are enabled/)).toBeTruthy();
  });
});
