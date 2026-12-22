import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchAuthSession } from 'aws-amplify/auth';

vi.mock('aws-amplify/auth', () => ({
  fetchAuthSession: vi.fn().mockRejectedValue(new Error('none')),
}));

import {
  API_BASE,
  createScopeChangeStories,
  getScopeChangeDecisions,
  getScopeChangeRequest,
  listScopeChangeRequests,
  resolveScopeChangeDuplicate,
  ScopeTransitionError,
  transitionScopeChangeRequest,
} from './oracle';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

beforeEach(() => vi.stubGlobal('fetch', vi.fn()));

describe('scope change lifecycle API', () => {
  const resolution = {
    candidate_request_id: 'c/d',
    decision: 'dismissed',
    actor: 'admin',
    reason: 'false positive',
    decided_at: '2026-12-22T00:00:00Z',
    audit_event_id: 'dup-1',
  };

  it('posts a dismissal with encoded IDs, auth, and a reason', async () => {
    vi.mocked(fetchAuthSession).mockResolvedValueOnce({
      tokens: { accessToken: { payload: {}, toString: () => 'test-access-token' } },
    });
    const response = {
      request: { id: 'a/b', duplicate_resolutions: [resolution] },
      resolution,
      audit_event_id: 'dup-1',
      candidate_request: null,
    };
    vi.mocked(fetch).mockResolvedValueOnce(Response.json(response));

    await expect(
      resolveScopeChangeDuplicate('a/b', 'c/d', 'dismiss', { reason: 'false positive' })
    ).resolves.toEqual(response);
    expect(fetch).toHaveBeenCalledWith(
      `${API_BASE}/api/v1/oracle/scope/change-requests/a%2Fb/duplicate-flags/c%2Fd/dismiss`,
      {
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer test-access-token',
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify({ actor: 'admin', reason: 'false positive' }),
      }
    );
  });

  it('preserves the merge target and defaults optional request and response fields', async () => {
    const response = {
      request: { id: 'a/b', status: 'Withdrawn', merged_into: 'c/d' },
      resolution: { ...resolution, decision: 'merged', reason: '', merged_into: 'c/d' },
    };
    const candidate_request = { id: 'c/d', merged_requests: [{ request_id: 'a/b' }] };
    vi.mocked(fetch).mockResolvedValueOnce(Response.json({ ...response, candidate_request }));

    await expect(resolveScopeChangeDuplicate('a/b', 'c/d', 'merge')).resolves.toEqual({
      ...response,
      candidate_request,
      audit_event_id: undefined,
    });
    expect(fetch).toHaveBeenCalledWith(
      `${API_BASE}/api/v1/oracle/scope/change-requests/a%2Fb/duplicate-flags/c%2Fd/merge`,
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ actor: 'admin', reason: '' }),
      })
    );

    vi.mocked(fetch).mockResolvedValueOnce(Response.json(response));
    await expect(resolveScopeChangeDuplicate('a/b', 'c/d', 'merge')).resolves.toEqual({
      ...response,
      candidate_request: null,
      audit_event_id: undefined,
    });
  });

  it.each([
    [404, JSON.stringify({ detail: 'Duplicate flag not found' }), 'Duplicate flag not found'],
    [
      409,
      JSON.stringify({ detail: { message: 'Merge target is not open' } }),
      'Merge target is not open',
    ],
    [502, 'not json', 'Duplicate flag resolution failed: 502'],
  ])('reports duplicate resolution errors (HTTP %i)', async (status, body, message) => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(body, { status }));
    await expect(resolveScopeChangeDuplicate('r1', 'r2', 'merge')).rejects.toThrow(message);
  });

  it('rejects a duplicate resolution response missing the updated request', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(Response.json({ resolution }));
    await expect(resolveScopeChangeDuplicate('r1', 'r2', 'dismiss')).rejects.toThrow(
      'Duplicate flag resolution returned no request'
    );
  });

  it('rejects a duplicate resolution response missing the decision', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(Response.json({ request: { id: 'r1' } }));
    await expect(resolveScopeChangeDuplicate('r1', 'r2', 'dismiss')).rejects.toThrow(
      'Duplicate flag resolution returned no decision'
    );
  });

  it('posts stories with auth and returns the updated request and created stories', async () => {
    vi.mocked(fetchAuthSession).mockResolvedValueOnce({
      tokens: { accessToken: { payload: {}, toString: () => 'test-access-token' } },
    });
    const stories = [{ title: 'Follow-up', priority: 2 }];
    const linked = [{ identifier: 'COM-8001', ...stories[0] }];
    const response = { request: { id: 'a/b', linked_stories: linked }, created: linked };
    vi.mocked(fetch).mockResolvedValueOnce(Response.json(response));

    await expect(createScopeChangeStories('a/b', stories)).resolves.toEqual(response);
    expect(fetch).toHaveBeenCalledWith(
      `${API_BASE}/api/v1/oracle/scope/change-requests/a%2Fb/stories`,
      {
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer test-access-token',
        }),
        body: JSON.stringify({ stories }),
      }
    );
    expect(new Headers(vi.mocked(fetch).mock.calls[0][1]?.headers).get('Content-Type')).toBe(
      'application/json'
    );

    vi.mocked(fetch).mockResolvedValueOnce(Response.json({ request: response.request }));
    await expect(createScopeChangeStories('a/b', stories)).resolves.toEqual({
      request: response.request,
      created: [],
    });
  });

  it.each([
    [400, JSON.stringify({ detail: 'Approval required' }), 'Approval required'],
    [422, JSON.stringify({ detail: { message: 'Invalid title' } }), 'Invalid title'],
    [502, 'not json', 'Scope change story creation failed: 502'],
  ])('reports story creation errors (HTTP %i)', async (status, body, message) => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(body, { status }));
    await expect(createScopeChangeStories('r1', [{ title: 'Follow-up' }])).rejects.toThrow(message);
  });

  it('rejects a story creation response missing the updated request', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(Response.json({ created: [] }));
    await expect(createScopeChangeStories('r1', [{ title: 'Follow-up' }])).rejects.toThrow(
      'Invalid scope change story creation response.'
    );
  });

  it('unwraps request lists and defaults missing items', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ items: [{ id: 'r1' }] }), { status: 200 })
    );
    await expect(listScopeChangeRequests()).resolves.toEqual([{ id: 'r1' }]);
    fetchMock.mockResolvedValueOnce(new Response('{}', { status: 200 }));
    await expect(listScopeChangeRequests()).resolves.toEqual([]);
    expect(fetchMock.mock.calls[0][0]).toBe(`${API_BASE}/api/v1/oracle/scope/change-requests`);
  });

  it('reports request and decision read errors', async () => {
    vi.mocked(fetch).mockResolvedValue(new Response('{}', { status: 503 }));
    await expect(getScopeChangeRequest('a/b')).rejects.toThrow(
      'Scope change request fetch failed: 503'
    );
    await expect(getScopeChangeDecisions('r1')).rejects.toThrow(
      'Scope change decisions fetch failed: 503'
    );
  });

  it('posts transitions and unwraps the response', async () => {
    const response = { request: { id: 'r1' }, applied: true };
    const fetchMock = vi
      .mocked(fetch)
      .mockResolvedValue(new Response(JSON.stringify(response), { status: 200 }));
    await expect(
      transitionScopeChangeRequest('r1', { to_status: 'Approved', rationale: 'yes' })
    ).resolves.toEqual({ request: response.request, decision: null, applied: true, error: null });
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({
      to_status: 'Approved',
      rationale: 'yes',
    });
  });

  it('surfaces structured transition errors', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(
        JSON.stringify({
          detail: {
            message: 'Cannot move Approved → Under Review. Allowed: Withdrawn.',
            allowed_transitions: ['Withdrawn'],
          },
        }),
        { status: 409 }
      )
    );
    await expect(
      transitionScopeChangeRequest('r1', { to_status: 'Under Review' })
    ).rejects.toMatchObject({
      status: 409,
      allowedTransitions: ['Withdrawn'],
      message: 'Cannot move Approved → Under Review. Allowed: Withdrawn.',
    } satisfies Partial<ScopeTransitionError>);
  });

  it('uses reviewer-required and non-JSON fallbacks', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          detail: { message: 'No reviewer assigned.', error: 'reviewer_required' },
        }),
        { status: 400 }
      )
    );
    await expect(transitionScopeChangeRequest('r1', { to_status: 'Approved' })).rejects.toThrow(
      'No reviewer assigned.'
    );
    vi.mocked(fetch).mockResolvedValueOnce(new Response('not json', { status: 500 }));
    await expect(transitionScopeChangeRequest('r1', { to_status: 'Approved' })).rejects.toThrow(
      'Scope change transition failed: 500'
    );
  });
});
