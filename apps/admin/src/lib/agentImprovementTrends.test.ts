import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('aws-amplify/auth', () => ({ fetchAuthSession: vi.fn() }));

import {
  agentEnabledForProfile,
  filterAgentTrendsForProfile,
  getAgentImprovementTrends,
} from './agentImprovementTrends';
import { API_BASE } from './helios';
import type { PageProfileScope } from './profileScope';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getAgentImprovementTrends', () => {
  it('requests the selected range and profile', async () => {
    const response = {
      generated_at: '2026-12-25T12:00:00+00:00',
      range: 'months',
      bucket_unit: 'month',
      period_count: 12,
      profile: 'seo',
      enabled_agents: ['seo'],
      agent_count: 1,
      total: 1,
      items: [],
      errors: [],
    };
    const fetchMock = vi.fn().mockResolvedValue(Response.json(response));
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      getAgentImprovementTrends({ range: 'months', profile: 'completeautomate' })
    ).resolves.toEqual(response);
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE}/api/v1/agent-self-improvement/trends?range=months&profile=completeautomate`,
      expect.any(Object)
    );
  });

  it('defaults to weeks and supports an agents filter', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ items: [] }));
    vi.stubGlobal('fetch', fetchMock);

    await getAgentImprovementTrends({ agents: ['seo', 'qa'] });
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE}/api/v1/agent-self-improvement/trends?range=weeks&agents=seo%2Cqa`,
      expect.any(Object)
    );
  });

  it('throws with the response status on failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 502 })));
    await expect(getAgentImprovementTrends()).rejects.toThrow(
      'Unable to load agent improvement trends (502)'
    );
  });
});

describe('profile filtering helpers', () => {
  const scope = (in_scope: string[]): PageProfileScope => ({
    profile: 'completeautomate',
    label: 'Complete Automate',
    loading: false,
    error: null,
    notice: null,
    profiles: [
      {
        name: 'completeautomate',
        label: 'Complete Automate',
        scope_text: '',
        in_scope,
        out_of_scope: [],
      } as unknown as PageProfileScope['profiles'][number],
    ],
  });

  it('matches agents by profile keywords', () => {
    expect(agentEnabledForProfile('seo', ['SEO', 'content'])).toBe(true);
    expect(agentEnabledForProfile('code-analyst', ['SEO', 'content'])).toBe(false);
    expect(agentEnabledForProfile('qa', [])).toBe(true);
    expect(agentEnabledForProfile('seo', ['route:agents'])).toBe(true);
  });

  it('filters trend items for the profile and falls back on errors', () => {
    const items = [{ agent_id: 'seo' }, { agent_id: 'code-analyst' }];
    expect(
      filterAgentTrendsForProfile(items, scope(['SEO', 'content', 'brand'])).map(
        (item) => item.agent_id
      )
    ).toEqual(['seo']);
    const errored = { ...scope(['SEO']), error: 'Could not load scope profiles.' };
    expect(filterAgentTrendsForProfile(items, errored)).toEqual(items);
    const empty = scope([]);
    expect(filterAgentTrendsForProfile(items, empty)).toEqual(items);
  });
});
