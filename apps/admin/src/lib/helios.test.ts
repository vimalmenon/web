import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('aws-amplify/auth', () => ({ fetchAuthSession: vi.fn() }));

import { fetchAuthSession } from 'aws-amplify/auth';
import { getFeatures } from './features';
import { matchesProfileFilter } from './po';
import {
  API_BASE,
  assignStoryToEpic,
  bulkAssignEpic,
  bulkUpdatePriority,
  createStoryIntake,
  getBacklog,
  getBurndown,
  getCoverageGaps,
  getGroomingStatus,
  getGroomingStatusList,
  getLeadStageCounts,
  getMainStories,
  getRecentActivity,
  getStoryStructureCompliance,
  getUxCoverage,
  listUxSuggestionsForProfile,
  optimisticPickUpItems,
  pickUpStory,
  qaReview,
  scoreColor,
  SOPHIA_BASE,
  stateColor,
  suggestNext,
  syncRoadmap,
  transitionStory,
  urgencyColor,
  type BacklogItem,
} from './helios';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('adds an encoded nonblank profile query without changing unscoped requests', async () => {
  const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(Response.json([])));
  vi.stubGlobal('fetch', fetchMock);

  await getFeatures(' ');
  await getFeatures('ops & design');
  await getRecentActivity(5, 'ops & design');
  await syncRoadmap('ops & design');

  expect(fetchMock).toHaveBeenNthCalledWith(1, `${API_BASE}/api/v1/features`, expect.any(Object));
  expect(fetchMock).toHaveBeenNthCalledWith(
    2,
    `${API_BASE}/api/v1/features?profile=ops%20%26%20design`,
    expect.any(Object)
  );
  expect(fetchMock).toHaveBeenNthCalledWith(
    3,
    `${SOPHIA_BASE}/po/recent-activity?limit=5&profile=ops%20%26%20design`,
    expect.any(Object)
  );
  expect(fetchMock).toHaveBeenNthCalledWith(
    4,
    `${SOPHIA_BASE}/po/roadmap/sync?profile=ops%20%26%20design`,
    expect.objectContaining({ method: 'POST' })
  );
});

describe('getUxCoverage', () => {
  it('fetches coverage with an encoded profile and API headers and returns the JSON', async () => {
    vi.mocked(fetchAuthSession).mockResolvedValueOnce({
      tokens: { accessToken: { payload: {}, toString: () => 'test-access-token' } },
    });
    const coverage = { profile: 'ops & design', coverage_pct: 75 };
    const fetchMock = vi.fn().mockResolvedValue(Response.json(coverage));
    vi.stubGlobal('fetch', fetchMock);

    await expect(getUxCoverage('ops & design')).resolves.toEqual(coverage);
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE}/api/v1/ux/coverage?profile=ops%20%26%20design`,
      {
        headers: expect.objectContaining({
          Authorization: 'Bearer test-access-token',
          'Content-Type': 'application/json',
          'X-Correlation-ID': expect.any(String),
        }),
      }
    );
  });

  it.each([
    [404, '{"detail":"Profile not found"}', 'Profile not found'],
    [500, '{}', 'UX coverage failed: 500'],
    [502, 'not JSON', 'UX coverage failed: 502'],
  ])('reports the expected error on HTTP %i', async (status, body, message) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body, { status })));

    await expect(getUxCoverage('ops')).rejects.toThrow(new Error(message));
  });
});

describe('listUxSuggestionsForProfile', () => {
  it.each([
    [undefined, 'all'],
    ['dismissed', 'dismissed'],
  ])('unwraps items and requests status %s as %s', async (status, queryStatus) => {
    const items = [{ id: 'suggestion-1', title: 'Improve keyboard navigation' }];
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ items }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(listUxSuggestionsForProfile('ops & design', status)).resolves.toEqual(items);
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE}/api/v1/ux/suggest-stories?status=${queryStatus}&profile=ops%20%26%20design`,
      expect.any(Object)
    );
  });

  it('throws an error with the response status on failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 503 })));

    await expect(listUxSuggestionsForProfile('ops')).rejects.toThrow(
      new Error('UX suggestions failed: 503')
    );
  });
});

describe('getStoryStructureCompliance', () => {
  it('returns the compliance counters on success', async () => {
    const response = { total: 10, missing_acceptance_criteria: 3, unparented: 1 };
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(response), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(getStoryStructureCompliance()).resolves.toEqual(response);
    expect(fetchMock).toHaveBeenCalledWith(
      `${SOPHIA_BASE}/po/story-structure/compliance`,
      expect.objectContaining({
        headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
      })
    );
  });

  it('returns unknown on an unsuccessful response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('nope', { status: 502 })));

    await expect(getStoryStructureCompliance()).resolves.toBe('unknown');
  });

  it('returns unknown when fetch rejects', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('net')));

    await expect(getStoryStructureCompliance()).resolves.toBe('unknown');
  });
});

describe('getBacklog', () => {
  it('unwraps ListResponse items before profile filtering', async () => {
    const items = [
      { identifier: 'COM-1', labels: ['profile:ops'] },
      { identifier: 'COM-2', labels: ['profile:design'] },
    ];
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ items }), { status: 200 }))
    );

    const unwrapped = await getBacklog();

    expect(
      unwrapped.filter((item) => matchesProfileFilter(item, 'ops')).map((item) => item.identifier)
    ).toEqual(['COM-1']);
  });

  it('unwraps the items array', async () => {
    const items = [{ identifier: 'COM-1' }];
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ items }), { status: 200 }))
    );

    await expect(getBacklog()).resolves.toEqual(items);
  });

  it('unwraps items and preserves optional grooming timestamps', async () => {
    const items = [
      {
        identifier: 'COM-1',
        title: 'Groomed',
        grooming_started_at: '2026-12-18T01:00:00Z',
        grooming_completed_at: '2026-12-18T02:00:00Z',
      },
      { identifier: 'COM-2' },
    ];
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ items }), { status: 200 }))
    );

    await expect(getBacklog()).resolves.toEqual(items);
  });

  it('unwraps ListResponse items with lifecycle v2 fields for the story detail view', async () => {
    const story = {
      identifier: 'COM-7050',
      title: 'Lifecycle story',
      parent: 'COM-1784',
      state: 'In Review',
      created_by: 'elara',
      acceptance_criteria: '- criteria one\n- criteria two',
      started_at: '2026-12-20T23:00:00Z',
      completed_at: null,
      picked_at: '2026-12-20T23:00:00Z',
      finished_at: null,
      labels: ['profile:admin'],
    };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [story] }), { status: 200 }))
    );

    await expect(getBacklog()).resolves.toEqual([story]);
  });

  it('filters by profile and returns the unwrapped stories with labels intact', async () => {
    const items = [{ identifier: 'COM-1', labels: ['profile:vimalmenon'] }];
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ items }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await getBacklog({ profile: 'vimalmenon' });

    expect(fetchMock).toHaveBeenCalledWith(
      `${SOPHIA_BASE}/po/backlog?profile=vimalmenon`,
      expect.objectContaining({
        headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
      })
    );
    expect(Array.isArray(result)).toBe(true);
    expect(result).toEqual(items);
  });

  it.each([
    { filter: 'completeautomate', query: '?profile=completeautomate' },
    { filter: { profile: 'all' }, query: '' },
    { filter: { profile: '  ' }, query: '' },
    { filter: ' work copy ', query: '?profile=work%20copy' },
  ])('unwraps items for filter $filter using query "$query"', async ({ filter, query }) => {
    const items = [{ identifier: 'COM-1' }];
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ items }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(getBacklog(filter)).resolves.toEqual(items);
    expect(fetchMock).toHaveBeenCalledWith(`${SOPHIA_BASE}/po/backlog${query}`, expect.anything());
  });

  it('returns a bare array without changing its contents or the zero-argument URL', async () => {
    const items = [{ identifier: 'COM-1' }];
    const fetchMock = vi.fn().mockResolvedValue(Response.json(items));
    vi.stubGlobal('fetch', fetchMock);

    await expect(getBacklog()).resolves.toEqual(items);
    expect(fetchMock).toHaveBeenCalledWith(`${SOPHIA_BASE}/po/backlog`, expect.anything());
  });
});

describe('getMainStories', () => {
  it('returns main_stories rather than items from the backlog response', async () => {
    const mainStories = [{ identifier: 'COM-2', title: 'Main story', children: [] }];
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          Response.json({ items: [{ identifier: 'COM-1' }], main_stories: mainStories })
        )
    );

    await expect(getMainStories()).resolves.toEqual(mainStories);
  });
});

describe('suggestNext', () => {
  it('returns pick reasoning and truncation metadata and preserves the backlog entries', async () => {
    const story = { identifier: 'COM-1', title: 'T', priority: 2, epic: 'COM-9', agent: null };
    const response = {
      recommendation: 'Pick COM-1',
      backlog: [story],
      focus_mapped: true,
      backlog_truncated: true,
      total_available: 22,
      pick_reason:
        'Only unstarted Ready story; weighted by profile allocation; no sequencing conflict',
      allocation_weighted: true,
      ready_only: true,
      sequencing_conflict: false,
    };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify(response), { status: 200 }))
    );

    const result = await suggestNext();

    expect(result.backlog_truncated).toBe(true);
    expect(result.total_available).toBe(22);
    expect(result.recommendation).toBe('Pick COM-1');
    expect(result.focus_mapped).toBe(true);
    expect(result.backlog).toEqual([story]);
    expect(result.pick_reason).toBe(response.pick_reason);
    expect(result.allocation_weighted).toBe(true);
    expect(result.ready_only).toBe(true);
    expect(result.sequencing_conflict).toBe(false);
  });

  describe('qaReview', () => {
    it('posts the verdict and evidence and returns the recorded review', async () => {
      const input = { verdict: 'pass' as const, evidence: ['https://example.com/ci/1'] };
      const review = {
        ...input,
        identifier: 'COM-1',
        state: 'Done',
        findings: '',
        reviewed_at: '2026-12-17T00:00:00Z',
        reviewer: 'quality-analyst',
      };
      const fetchMock = vi.fn().mockResolvedValue(Response.json(review));
      vi.stubGlobal('fetch', fetchMock);

      await expect(qaReview('COM-1', input)).resolves.toEqual(review);
      expect(fetchMock).toHaveBeenCalledWith(
        `${SOPHIA_BASE}/po/story/COM-1/qa-review`,
        expect.objectContaining({ method: 'POST', body: JSON.stringify(input) })
      );
    });

    it('reports failed reviews from the API as request errors', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 422 })));

      await expect(qaReview('COM-1', { verdict: 'pass' })).rejects.toThrow('QA review failed: 422');
    });
  });

  it('includes acceptance criteria in the manual intake API payload', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ identifier: 'COM-1', url: null }));
    vi.stubGlobal('fetch', fetchMock);
    const fields = {
      title: 'Story',
      description: 'Details',
      priority: 2,
      parent: 'COM-9',
      state: 'Backlog',
    };

    await createStoryIntake({
      ...fields,
      acceptanceCriteria: 'Given a draft, verify the saved criteria.',
      profile: 'vimalmenon',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      `${SOPHIA_BASE}/po/create-story`,
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          ...fields,
          profile: 'vimalmenon',
          acceptance_criteria: 'Given a draft, verify the saved criteria.',
          labels: [],
        }),
      })
    );
  });

  it('defaults the intake payload profile to admin', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ identifier: 'COM-2', url: null }));
    vi.stubGlobal('fetch', fetchMock);

    await createStoryIntake({
      title: 'Story',
      description: 'Details',
      priority: 3,
      parent: null,
      state: 'Backlog',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      `${SOPHIA_BASE}/po/create-story`,
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          title: 'Story',
          description: 'Details',
          priority: 3,
          parent: null,
          state: 'Backlog',
          profile: 'admin',
          acceptance_criteria: '',
          labels: [],
        }),
      })
    );
  });

  it('returns an empty backlog with undefined metadata when the fields are omitted', async () => {
    const response = { recommendation: 'none', backlog: [], focus_mapped: true };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify(response), { status: 200 }))
    );

    const result = await suggestNext();

    expect(result.backlog).toEqual([]);
    expect(result.backlog_truncated).toBe(undefined);
    expect(result.total_available).toBe(undefined);
  });

  it('rejects on a non-2xx response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 500 })));

    await expect(suggestNext()).rejects.toThrow('Suggest-next failed: 500');
  });
});

describe('transitionStory', () => {
  it('returns the transitioned story', async () => {
    const story = { identifier: 'COM-1', state: 'In Progress' };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(story)));

    await expect(transitionStory('COM-1', 'In Progress')).resolves.toEqual(story);
  });

  it('surfaces the DoR detail from a conflict response', async () => {
    const detail = 'story is not ready; unmet requirements: Sized — ...';
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ detail }, { status: 409 })));

    await expect(transitionStory('COM-1', 'In Progress')).rejects.toThrow(detail);
  });

  it('falls back to the status message when the body is not JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('not json', { status: 502 })));

    await expect(transitionStory('COM-1', 'In Progress')).rejects.toThrow(
      'Story transition failed: 502'
    );
  });

  it.each([
    ['missing', {}],
    ['non-string', { detail: 123 }],
    ['whitespace-only', { detail: '   ' }],
  ])('falls back to the status message when detail is %s', async (_label, body) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(body, { status: 409 })));

    await expect(transitionStory('COM-1', 'In Progress')).rejects.toThrow(
      'Story transition failed: 409'
    );
  });
});

describe('pickUpStory', () => {
  const pending: BacklogItem = {
    identifier: 'COM-1',
    title: 'Pending story',
    state: 'Pending',
    priority: null,
    assignee: null,
    parent: null,
    url: null,
    labels: [],
  };
  const other = { ...pending, identifier: 'COM-2', state: 'Ready' };
  const previous = [pending, other];
  const todo = { ...pending, state: 'Todo' };

  it('updates only the matching story without mutating the previous backlog', () => {
    const items = optimisticPickUpItems(previous, 'COM-1');

    expect(items).toEqual([todo, other]);
    expect(items[1]).toBe(other);
    expect(previous[0].state).toBe('Pending');
  });

  it('sets Todo immediately and delegates the POST without rolling back on success', async () => {
    const response = { identifier: 'COM-1', state: 'Todo' };
    const fetchMock = vi.fn().mockResolvedValue(Response.json(response));
    vi.stubGlobal('fetch', fetchMock);
    const state = { getBacklog: vi.fn(() => previous), setBacklog: vi.fn() };

    const result = pickUpStory('COM-1', { state });
    expect(state.setBacklog).toHaveBeenCalledExactlyOnceWith([todo, other]);

    await expect(result).resolves.toEqual({ ok: true, ...response });
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      `${SOPHIA_BASE}/po/story/COM-1/transition`,
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ state: 'Todo' }) })
    );
    expect(state.setBacklog).toHaveBeenCalledTimes(1);
  });

  it.each([
    {
      status: 409,
      response: () => Response.json({ detail: ' story is not ready ' }, { status: 409 }),
      error: 'story is not ready',
    },
    {
      status: 500,
      response: () => new Response('not json', { status: 500 }),
      error: 'Could not move this story to Todo. Please try again.',
    },
  ])('rolls back and returns a useful message on HTTP $status', async ({ response, error }) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response()));
    const state = {
      getBacklog: () => previous,
      setBacklog: vi.fn<(items: BacklogItem[]) => void>(),
    };

    await expect(pickUpStory('COM-1', { state })).resolves.toEqual({
      ok: false,
      identifier: 'COM-1',
      state: 'Todo',
      error,
    });
    expect(state.setBacklog).toHaveBeenCalledTimes(2);
    expect(state.setBacklog).toHaveBeenNthCalledWith(1, [todo, other]);
    expect(state.setBacklog).toHaveBeenNthCalledWith(2, previous);
    const [optimistic, restored] = state.setBacklog.mock.calls.map(([items]) =>
      items.filter((item) => item.state === 'Todo').map((item) => item.identifier)
    );
    expect(optimistic).toEqual(['COM-1']);
    expect(restored).toEqual([]);
  });

  it('reconciles a different server state against the current backlog', async () => {
    const state = {
      getBacklog: vi.fn().mockReturnValueOnce(previous).mockReturnValueOnce([todo]),
      setBacklog: vi.fn(),
    };
    const transition = vi.fn().mockResolvedValue({ identifier: 'COM-1', state: 'Ready' });

    await expect(pickUpStory('COM-1', { state, transition })).resolves.toEqual({
      ok: true,
      identifier: 'COM-1',
      state: 'Ready',
    });
    expect(transition).toHaveBeenCalledExactlyOnceWith('COM-1', 'Todo');
    expect(state.setBacklog).toHaveBeenCalledTimes(2);
    expect(state.setBacklog).toHaveBeenNthCalledWith(1, [todo, other]);
    expect(state.setBacklog).toHaveBeenNthCalledWith(2, [{ ...pending, state: 'Ready' }]);
  });

  it('works without a state adapter and falls back to the requested identifier and state', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({})));

    await expect(pickUpStory('COM-1')).resolves.toEqual({
      ok: true,
      identifier: 'COM-1',
      state: 'Todo',
    });
  });
});

describe('getBurndown', () => {
  it.each([
    ['2026-12-14', '?start=2026-12-14'],
    ['2026-12-14&other=true', '?start=2026-12-14%26other%3Dtrue'],
    ['', ''],
  ])('constructs the request URL for start %j', async (start, query) => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ empty: true }));
    vi.stubGlobal('fetch', fetchMock);

    await getBurndown({ start });
    expect(fetchMock).toHaveBeenCalledWith(`${SOPHIA_BASE}/po/burndown${query}`, expect.anything());
  });

  it('uses the backend detail for a rejected start date', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(Response.json({ detail: 'Invalid start date.' }, { status: 422 }))
    );

    await expect(getBurndown({ start: 'invalid' })).rejects.toThrow('Invalid start date.');
  });

  it('falls back to the status when the error response is not JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('Unavailable', { status: 502 })));

    await expect(getBurndown()).rejects.toThrow('Burndown failed: 502');
  });

  it('preserves optional ETA fields and accepts payloads without them', async () => {
    const withEta = {
      start: '2026-12-10',
      end: '2026-12-18',
      total: 5,
      remaining: 2,
      completed: 3,
      points: [],
      empty: false,
      projected_days_to_finish: 4,
      projected_finish_date: '2026-12-22',
      rate_basis: 'last_7_days',
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(withEta), { status: 200 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            start: null,
            end: null,
            total: 0,
            remaining: 0,
            completed: 0,
            points: [],
            empty: true,
          }),
          { status: 200 }
        )
      );
    vi.stubGlobal('fetch', fetchMock);

    await expect(getBurndown()).resolves.toEqual(withEta);
    await expect(getBurndown()).resolves.toEqual({
      start: null,
      end: null,
      total: 0,
      remaining: 0,
      completed: 0,
      points: [],
      empty: true,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      `${SOPHIA_BASE}/po/burndown`,
      expect.objectContaining({
        headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
      })
    );
  });
});

describe('getLeadStageCounts', () => {
  it('returns counts and total from the stage-count endpoint', async () => {
    const body = { counts: { discovery: 1, qualified: 2, won: 0 }, total: 3 };
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(body), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(getLeadStageCounts()).resolves.toEqual(body);
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE}/leads/stage-count`,
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
      })
    );
  });

  it('derives total from counts when the response omits total', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ counts: { discovery: 2, qualified: 1 } }), {
          status: 200,
        })
      )
    );

    await expect(getLeadStageCounts()).resolves.toEqual({
      counts: { discovery: 2, qualified: 1 },
      total: 3,
    });
  });

  it('defaults counts to an empty object and total to zero for a sparse response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ counts: null }), { status: 200 }))
    );

    await expect(getLeadStageCounts()).resolves.toEqual({ counts: {}, total: 0 });
  });

  it('throws when the stage-count request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('nope', { status: 503 })));

    await expect(getLeadStageCounts()).rejects.toThrow('Stage counts request failed: 503');
  });
});

describe('getGroomingStatus', () => {
  it('unwraps the FastAPI ListResponse items wrapper', async () => {
    const items = [
      { promoted: 4, flagged: 2, split: 1 },
      { promoted: 1, flagged: 0, split: 0 },
    ];
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockImplementation(() =>
          Promise.resolve(new Response(JSON.stringify({ items }), { status: 200 }))
        )
    );

    await expect(getGroomingStatusList()).resolves.toEqual(items);
    await expect(getGroomingStatus()).resolves.toEqual(items[0]);
  });

  it('throws on an unsuccessful response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('nope', { status: 404 })));
    await expect(getGroomingStatus()).rejects.toThrow('Grooming status failed: 404');
  });
});

describe('getCoverageGaps and assignStoryToEpic', () => {
  it('returns stale epics and available epic targets from coverage gaps', async () => {
    const body = {
      orphans: [],
      empty_epics: [],
      stale_epics: [
        {
          identifier: 'COM-1',
          title: 'Stale epic',
          state: 'Todo',
          priority: 1,
          url: null,
          detail: 'stale child stories (last activity 2025-12-01)',
        },
      ],
      epics_missing_ac: [],
      epics: [{ identifier: 'COM-1', title: 'Stale epic', state: 'Todo', priority: 1 }],
      summary: { orphans: 0, empty_epics: 0, stale_epics: 1, epics_missing_ac: 0, total: 1 },
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(body), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(getCoverageGaps()).resolves.toEqual(body);
    expect(fetchMock).toHaveBeenCalledWith(
      `${SOPHIA_BASE}/po/coverage-gaps`,
      expect.objectContaining({
        headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
      })
    );
  });

  it('POSTs the encoded story id and epic body when assigning', async () => {
    const response = { identifier: 'COM 1/x', epic_identifier: 'COM-10' };
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(response), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(assignStoryToEpic('COM 1/x', 'COM-10')).resolves.toEqual(response);
    expect(fetchMock).toHaveBeenCalledWith(
      `${SOPHIA_BASE}/po/stories/COM%201%2Fx/assign-epic`,
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ epic_identifier: 'COM-10' }),
      })
    );
  });

  it('surfaces the server detail when assignment fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: 'target is not a recognized epic: COM-11' }), {
          status: 400,
        })
      )
    );

    await expect(assignStoryToEpic('COM-1', 'COM-11')).rejects.toThrow(
      'target is not a recognized epic: COM-11'
    );
  });

  it('falls back to the status when assignment error body has no detail', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('not-json', { status: 502 })));

    await expect(assignStoryToEpic('COM-1', 'COM-10')).rejects.toThrow('Assign epic failed: 502');
  });
});

describe('bulkUpdatePriority and bulkAssignEpic', () => {
  it('POSTs identifiers and priority and returns the per-story result', async () => {
    const response = {
      updated: [{ identifier: 'COM-1', priority: 2, error: null }],
      failed: [{ identifier: 'COM-2', priority: null, error: 'closed' }],
      priority: 2,
      actor: 'admin',
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(response), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(bulkUpdatePriority(['COM-1', 'COM-2'], 2)).resolves.toEqual(response);
    expect(fetchMock).toHaveBeenCalledWith(
      `${SOPHIA_BASE}/po/stories/bulk-priority`,
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ identifiers: ['COM-1', 'COM-2'], priority: 2 }),
      })
    );
  });

  it('surfaces bulk priority detail and status fallbacks', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ detail: 'priority must be 0-4' }), { status: 400 })
        )
    );
    await expect(bulkUpdatePriority(['COM-1'], 9)).rejects.toThrow('priority must be 0-4');

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('nope', { status: 502 })));
    await expect(bulkUpdatePriority(['COM-1'], 2)).rejects.toThrow(
      'Bulk priority update failed: 502'
    );
  });

  it('POSTs identifiers and epic_identifier and returns the per-story result', async () => {
    const response = {
      updated: [{ identifier: 'COM-1', epic_identifier: 'COM-10', error: null }],
      failed: [],
      epic_identifier: 'COM-10',
      actor: 'admin',
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(response), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(bulkAssignEpic(['COM-1'], 'COM-10')).resolves.toEqual(response);
    expect(fetchMock).toHaveBeenCalledWith(
      `${SOPHIA_BASE}/po/stories/bulk-assign-epic`,
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ identifiers: ['COM-1'], epic_identifier: 'COM-10' }),
      })
    );
  });

  it('surfaces bulk epic detail and status fallbacks', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ detail: 'unknown epic: COM-99' }), { status: 400 })
        )
    );
    await expect(bulkAssignEpic(['COM-1'], 'COM-99')).rejects.toThrow('unknown epic: COM-99');

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('nope', { status: 500 })));
    await expect(bulkAssignEpic(['COM-1'], 'COM-10')).rejects.toThrow(
      'Bulk assign epic failed: 500'
    );
  });
});

describe('semantic colour helpers', () => {
  it('uses WCAG AA design-token utilities for urgency, state and score tones', () => {
    expect(urgencyColor('high')).toBe('text-danger bg-danger/10');
    expect(urgencyColor('medium')).toBe('text-warning bg-warning/10');
    expect(urgencyColor('low')).toBe('text-muted bg-surface-muted');
    expect(urgencyColor('unknown')).toBe('text-muted bg-surface-muted');

    expect(stateColor('discovery')).toBe('text-info bg-info/10');
    expect(stateColor('contacted')).toBe('text-primary bg-primary/10');
    expect(stateColor('qualified')).toBe('text-success bg-success/10');
    expect(stateColor('not_interested')).toBe('text-muted bg-surface-muted');
    expect(stateColor('won')).toBe('text-warning bg-warning/10');
    expect(stateColor('unknown')).toBe('text-muted bg-surface-muted');

    expect(scoreColor(9)).toBe('text-success');
    expect(scoreColor(6)).toBe('text-warning');
    expect(scoreColor(2)).toBe('text-muted');
  });
});
