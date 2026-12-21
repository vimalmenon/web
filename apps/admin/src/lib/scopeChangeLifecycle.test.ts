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
  ScopeTransitionError,
  transitionScopeChangeRequest,
} from './oracle';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

beforeEach(() => vi.stubGlobal('fetch', vi.fn()));

describe('scope change lifecycle API', () => {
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
