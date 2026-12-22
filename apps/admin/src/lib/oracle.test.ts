import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiHeaders } from './helios';

vi.mock('./helios', () => ({
  API_BASE: 'https://focus.test',
  apiHeaders: vi.fn().mockResolvedValue({}),
}));

import {
  activateFocusArea,
  activateProfile,
  addFocusArea,
  askProfileProgress,
  clearActiveFocus,
  cloneProfile,
  createProfile,
  deleteFocusArea,
  deriveFocusAreas,
  getOracleParameters,
  getProfilesDrift,
  getProfilesHealth,
  getProfileProgressFeed,
  getProfileTimeline,
  getScopeChangeImpact,
  getScopeProfileState,
  getScopeQuota,
  listAllocationProposals,
  listFocusAreas,
  listGuidelines,
  listProfiles,
  previewProfileActivation,
  recordProfileProgressFeed,
  ScopePayloadError,
  ScopeActivationConfirmationError,
  updateAllocations,
  updateProfile,
  type ProfileProgressAnswer,
  type ProfileProgressFeedItem,
} from './oracle';

describe('Oracle profile progress client', () => {
  const profile = 'work / growth';
  const endpoint = 'https://focus.test/api/v1/oracle/scope/profiles/work%20%2F%20growth/progress';
  const headers = { Authorization: 'Bearer test-token' };
  const feed: ProfileProgressFeedItem = {
    profile,
    generated_at: '2026-12-22T00:00:00Z',
    rollup_available: true,
    rollup_stale: false,
    counts: { done: 3, total: 5, features: [{ feature: 'SE0', done: 3, total: 5 }] },
    moved: [],
    blocked: [],
    next: [],
    summary: 'Three stories done.',
    citations: [],
  };
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('gets the authenticated feed at the requested limit and unwraps items and latest', async () => {
    vi.mocked(apiHeaders).mockResolvedValueOnce(headers);
    fetchMock.mockResolvedValueOnce(Response.json({ profile, items: [feed], latest: feed }));

    await expect(getProfileProgressFeed(profile, 4)).resolves.toEqual({
      items: [feed],
      latest: feed,
    });
    expect(fetchMock).toHaveBeenCalledWith(`${endpoint}/feed?limit=4`, { headers });
  });

  it('accepts a bare list and defaults to ten items and a null latest', async () => {
    fetchMock.mockResolvedValueOnce(Response.json([feed]));

    await expect(getProfileProgressFeed(profile)).resolves.toEqual({ items: [feed], latest: null });
    expect(fetchMock).toHaveBeenCalledWith(`${endpoint}/feed?limit=10`, { headers: {} });
  });

  it('records a feed with an authenticated POST and no body', async () => {
    vi.mocked(apiHeaders).mockResolvedValueOnce(headers);
    fetchMock.mockResolvedValueOnce(Response.json(feed));

    await expect(recordProfileProgressFeed(profile)).resolves.toEqual(feed);
    expect(fetchMock).toHaveBeenCalledWith(`${endpoint}/feed`, { method: 'POST', headers });
  });

  it.each([
    [getProfileProgressFeed, 'Profile progress feed fetch failed: 503'],
    [recordProfileProgressFeed, 'Profile progress feed update failed: 503'],
  ])('reports a failure from %s', async (request, message) => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 503 }));
    await expect(request(profile)).rejects.toThrow(message);
  });

  it('posts the question as authenticated JSON and returns the answer', async () => {
    const question = 'What is next?';
    const answer: ProfileProgressAnswer = {
      profile,
      question,
      grounded: true,
      rollup_available: true,
      rollup_stale: false,
      counts: feed.counts,
      answer: 'The next story is queued.',
      citations: [],
      feed,
    };
    vi.mocked(apiHeaders).mockResolvedValueOnce(headers);
    fetchMock.mockResolvedValueOnce(Response.json(answer));

    await expect(askProfileProgress(profile, question)).resolves.toEqual(answer);
    expect(fetchMock).toHaveBeenCalledWith(`${endpoint}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ question }),
    });
  });

  it('surfaces a string detail from the chat API', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ detail: 'Unknown profile' }, { status: 404 }));
    await expect(askProfileProgress(profile, 'What is next?')).rejects.toThrow('Unknown profile');
  });

  it.each(['{}', '{"detail":{"message":"not a string detail"}}', 'Service unavailable'])(
    'reports the chat status if the response has no string detail: %s',
    async (body) => {
      fetchMock.mockResolvedValueOnce(new Response(body, { status: 503 }));
      await expect(askProfileProgress(profile, 'What is next?')).rejects.toThrow(
        'Profile progress chat failed: 503'
      );
    }
  );
});

describe('Oracle focus area actions', () => {
  const endpoint = 'https://focus.test/api/v1/oracle/focus-areas';

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async () => Response.json({ focuses: ['Admin'], active: null }))
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('deleteFocusArea sends a DELETE request with the focus name', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ focuses: ['Admin'], active: null }), { status: 200 })
      );
    vi.stubGlobal('fetch', fetchMock);

    const result = await deleteFocusArea('Growth');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('https://focus.test/api/v1/oracle/focus-areas');
    const request = fetchMock.mock.calls[0][1] as RequestInit;
    expect(request.method).toBe('DELETE');
    expect(JSON.parse(String(request.body))).toEqual({ name: 'Growth' });
    expect(result).toEqual({ focuses: ['Admin'], active: null });
  });

  it('deleteFocusArea surfaces the backend detail on non-ok responses', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ detail: "Focus 'Growth' does not exist" }), { status: 400 })
      );
    vi.stubGlobal('fetch', fetchMock);

    await expect(deleteFocusArea('Growth')).rejects.toThrow("Focus 'Growth' does not exist");
  });

  it('deleteFocusArea uses a generic error when no detail is provided', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 500 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(deleteFocusArea('Growth')).rejects.toThrow('Failed to delete focus area: 500');
  });

  it('clearActiveFocus sends a POST request without a body', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ focuses: ['Admin'], active: null }), { status: 200 })
      );
    vi.stubGlobal('fetch', fetchMock);

    const result = await clearActiveFocus();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('https://focus.test/api/v1/oracle/focus-areas/clear');
    const request = fetchMock.mock.calls[0][1] as RequestInit;
    expect(request.method).toBe('POST');
    expect(request.body).toBeUndefined();
    expect(request.headers).toEqual({});
    expect(result).toEqual({ focuses: ['Admin'], active: null });
  });

  it('clearActiveFocus throws a generic error on non-ok responses', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 502 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(clearActiveFocus()).rejects.toThrow('Failed to clear active focus: 502');
  });

  it('encodes a specified profile in the list query and omits the default query', async () => {
    await listFocusAreas('work & growth');
    await listFocusAreas();
    expect(fetch).toHaveBeenNthCalledWith(1, `${endpoint}?profile=work%20%26%20growth`, {
      headers: {},
    });
    expect(fetch).toHaveBeenNthCalledWith(2, endpoint, { headers: {} });
  });

  it.each([
    { mutate: addFocusArea, path: endpoint },
    { mutate: activateFocusArea, path: `${endpoint}/activate` },
  ])('includes the profile only when supplied for $path', async ({ mutate, path }) => {
    await mutate('Growth', 'Oracle', 'work');
    await mutate('Growth', 'Oracle');
    expect(fetch).toHaveBeenNthCalledWith(1, path, {
      method: 'POST',
      headers: {},
      body: JSON.stringify({ name: 'Growth', feature: 'Oracle', profile: 'work' }),
    });
    expect(fetch).toHaveBeenNthCalledWith(2, path, {
      method: 'POST',
      headers: {},
      body: JSON.stringify({ name: 'Growth', feature: 'Oracle' }),
    });
  });

  it('scopes delete and clear by profile in the body', async () => {
    await deleteFocusArea('Growth', 'work');
    await clearActiveFocus('work');
    expect(fetch).toHaveBeenNthCalledWith(1, endpoint, {
      method: 'DELETE',
      headers: {},
      body: JSON.stringify({ name: 'Growth', profile: 'work' }),
    });
    expect(fetch).toHaveBeenNthCalledWith(2, `${endpoint}/clear`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile: 'work' }),
    });
  });

  it.each([undefined, 'work'])('derives focus areas for profile %s', async (profile) => {
    const result = {
      focuses: ['Growth'],
      active: 'Growth',
      features: { Growth: 'Oracle' },
      profile: profile ?? 'admin',
      inherited: false,
      version: 2,
      updated_at: '2026-01-01T00:00:00Z',
      fallback: { focuses: ['Admin'], active: null, features: {} },
    };
    vi.mocked(fetch).mockResolvedValueOnce(new Response(JSON.stringify(result)));

    await expect(deriveFocusAreas(profile)).resolves.toEqual(result);
    expect(fetch).toHaveBeenCalledWith(`${endpoint}/derive`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile: profile ?? 'admin', actor: 'admin' }),
    });
  });

  it.each([
    ['{"detail":"Unknown profile"}', 'Unknown profile'],
    ['{"detail":{"message":"Invalid intent"}}', 'Invalid intent'],
    ['{}', 'Failed to derive focus areas from business intent: 422'],
    ['not JSON', 'Failed to derive focus areas from business intent: 422'],
  ])('surfaces a derivation error for %s', async (body, message) => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(body, { status: 422 }));
    await expect(deriveFocusAreas('work')).rejects.toThrow(message);
  });
});

describe('Oracle scope profile client', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('listProfiles GETs profiles once and returns the unwrapped array', async () => {
    const response = {
      items: [
        {
          name: 'completeautomate',
          label: 'Complete Automate',
          scope_text: 'Automate everything.',
          in_scope: ['automation'],
          out_of_scope: ['manual work'],
          created_at: null,
          updated_at: '2026-01-01T00:00:00Z',
        },
      ],
      active_profile: 'completeautomate',
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(response), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await listProfiles();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('https://focus.test/api/v1/oracle/scope/profiles');
    expect(result).toEqual(response.items);
  });

  it('listProfiles returns an empty array when items are missing', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 200 })));

    await expect(listProfiles()).resolves.toEqual([]);
  });

  it('getScopeProfileState unwraps profiles and preserves metadata', async () => {
    const profiles = [{ name: 'admin' }];
    const allocations = { admin: 20, vimalmenon: 30, completeautomate: 50 };
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(Response.json({ items: profiles, active_profile: 'admin', allocations }))
    );

    await expect(getScopeProfileState()).resolves.toEqual({
      profiles,
      activeProfile: 'admin',
      allocations,
    });
  });

  it('getScopeProfileState supplies defaults when the envelope fields are missing', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 200 })));

    await expect(getScopeProfileState()).resolves.toEqual({
      profiles: [],
      activeProfile: '',
      allocations: { admin: 0, vimalmenon: 0, completeautomate: 0 },
    });
  });

  it('getProfileTimeline GETs the encoded timeline URL and unwraps events', async () => {
    const response = {
      profile: 'work copy',
      audit_url: '/api/v1/oracle/scope/audit',
      items: [{ id: 'event-1', profile: 'work copy' }],
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(response), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(getProfileTimeline('work copy', 25)).resolves.toEqual(response.items);
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://focus.test/api/v1/oracle/scope/profiles/work%20copy/timeline?limit=25'
    );
    expect((fetchMock.mock.calls[0][1] as RequestInit).method).toBe('GET');
  });

  it('getProfileTimeline uses the default limit and returns an empty array when items are missing', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(getProfileTimeline('admin')).resolves.toEqual([]);
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://focus.test/api/v1/oracle/scope/profiles/admin/timeline?limit=50'
    );
  });

  it.each([
    { load: listGuidelines, items: [{ id: 'guideline-1' }] },
    { load: listAllocationProposals, items: [{ id: 'proposal-1' }] },
    { load: getOracleParameters, items: [{ key: 'parameter-1' }] },
  ])(
    '$load.name unwraps items and returns an empty array when they are missing',
    async ({ load, items }) => {
      vi.stubGlobal(
        'fetch',
        vi
          .fn()
          .mockResolvedValueOnce(Response.json({ items }))
          .mockResolvedValueOnce(Response.json({}))
      );

      await expect(load()).resolves.toEqual(items);
      await expect(load()).resolves.toEqual([]);
    }
  );

  it('getProfileTimeline throws on a non-ok response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 502 })));

    await expect(getProfileTimeline('completeautomate', 25)).rejects.toThrow(
      'Failed to load profile history: 502'
    );
  });

  it('activateProfile POSTs the profile name and returns the activated profile', async () => {
    const response = {
      active_profile: 'completeautomate',
      scope_version: 3,
      profile: {
        name: 'completeautomate',
        label: 'Complete Automate',
        scope_text: 'Automate everything.',
        in_scope: ['automation'],
        out_of_scope: ['manual work'],
        created_at: null,
        updated_at: '2026-01-01T00:00:00Z',
      },
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(response), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await activateProfile('completeautomate');

    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://focus.test/api/v1/oracle/scope/profiles/completeautomate/activate'
    );
    const request = fetchMock.mock.calls[0][1] as RequestInit;
    expect(request.method).toBe('POST');
    expect(result).toEqual(response);
  });

  it('previewProfileActivation GETs the encoded preview URL', async () => {
    const response = {
      profile: 'vimalmenon',
      label: 'Vimal Menon',
      requires_confirmation: true,
      already_active: false,
      current_version: 2,
      current_scope: { scope_text: 'Current', in_scope: [], out_of_scope: [] },
      proposed_scope: { scope_text: 'Proposed', in_scope: ['work'], out_of_scope: [] },
      diff: {
        changed: true,
        scope_text_changed: true,
        scope_text_unified: '-Current\n+Proposed',
        in_scope_added: ['work'],
        in_scope_removed: [],
        out_of_scope_added: [],
        out_of_scope_removed: [],
      },
      diff_hash: 'abc',
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(response), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(previewProfileActivation('vimalmenon')).resolves.toEqual(response);
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://focus.test/api/v1/oracle/scope/profiles/vimalmenon/activation-preview'
    );
    expect((fetchMock.mock.calls[0][1] as RequestInit).method).toBe('GET');
  });

  it('previewProfileActivation throws on a non-ok response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 502 })));

    await expect(previewProfileActivation('vimalmenon')).rejects.toThrow(
      'Failed to load activation preview: 502'
    );
  });

  it('activateProfile POSTs a confirmation request body', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({}), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await activateProfile('vimalmenon', { confirm: true, diff_hash: 'abc' });

    expect(JSON.parse(String((fetchMock.mock.calls[0][1] as RequestInit).body))).toEqual({
      confirm: true,
      diff_hash: 'abc',
    });
  });

  it('activateProfile preserves confirmation details from a 409', async () => {
    const preview = {
      profile: 'vimalmenon',
      label: 'Vimal Menon',
      requires_confirmation: true,
      already_active: false,
      current_version: 2,
      current_scope: { scope_text: 'Current', in_scope: [], out_of_scope: [] },
      proposed_scope: { scope_text: 'Proposed', in_scope: [], out_of_scope: [] },
      diff: {
        changed: true,
        scope_text_changed: true,
        scope_text_unified: '',
        in_scope_added: [],
        in_scope_removed: [],
        out_of_scope_added: [],
        out_of_scope_removed: [],
      },
      diff_hash: 'abc',
    };
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          detail: { message: 'Please confirm this change', stale: true, preview },
        }),
        { status: 409 }
      )
    );
    vi.stubGlobal('fetch', fetchMock);

    const error = await activateProfile('vimalmenon').catch((value: unknown) => value);

    expect(error).toBeInstanceOf(ScopeActivationConfirmationError);
    expect(error).toMatchObject({
      message: 'Please confirm this change',
      stale: true,
      preview,
    });
  });

  it('listProfiles throws on a non-ok response', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 502 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(listProfiles()).rejects.toThrow('502');
  });

  it('getProfilesDrift GETs the drift response', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          profiles: [
            {
              name: 'admin',
              label: 'Admin',
              drifted: true,
              dormant_features: [],
              out_of_scope_stories: [],
            },
          ],
          total_classified_stories: 0,
          error: null,
        }),
        { status: 200 }
      )
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await getProfilesDrift();

    expect(result.profiles.length).toBe(1);
    expect(result.profiles[0].drifted).toBe(true);
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://focus.test/api/v1/oracle/scope/profiles/drift'
    );
  });

  it('getScopeChangeImpact GETs the impact preview', async () => {
    const response = {
      request_id: 'scr-1',
      base_version: 2,
      rollups: [],
      intent_routes: [],
      downstream_consumers: [],
      allocation_impact: null,
      active_sprint: null,
      warnings: [],
      computed_at: '2026-12-15T10:00:00Z',
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(response), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(getScopeChangeImpact('scr-1')).resolves.toEqual(response);
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://focus.test/api/v1/oracle/scope/change-requests/scr-1/impact'
    );
  });

  it('getScopeChangeImpact throws on a non-ok response', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 502 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(getScopeChangeImpact('scr-1')).rejects.toThrow('502');
  });

  it('getProfilesHealth GETs the health response', async () => {
    const response = {
      checked_at: null,
      error: null,
      profiles: [
        {
          healthy: false,
          label: 'Admin',
          name: 'admin',
          warnings: [
            {
              field: 'in_scope',
              kind: 'inactive_parameter',
              message: "Profile 'admin': parameter 'old' is inactive.",
              reference: 'param:old',
            },
          ],
        },
      ],
      total_warnings: 1,
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(response), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await getProfilesHealth();

    expect(result).toEqual(response);
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://focus.test/api/v1/oracle/scope/profiles/health'
    );
  });

  it('getProfilesHealth throws on a non-ok response', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 502 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(getProfilesHealth()).rejects.toThrow('502');
  });

  it('getScopeQuota GETs the quota response', async () => {
    const response = {
      window_days: 30,
      tolerance_pct: 10,
      total_stories: 10,
      profiles: [],
      untagged_count: 0,
      untagged_pct: 0,
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(response), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(getScopeQuota()).resolves.toEqual(response);
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://focus.test/api/v1/oracle/scope/profiles/quota'
    );
    expect((fetchMock.mock.calls[0][1] as RequestInit).method).toBe('GET');
  });

  it('getScopeQuota throws on a non-ok response', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 502 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(getScopeQuota()).rejects.toThrow('Failed to load allocation quota: 502');
  });

  it('activateProfile throws on a non-ok response', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 502 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(activateProfile('completeautomate')).rejects.toThrow('502');
  });

  it('cloneProfile POSTs the new name and returns the cloned profile', async () => {
    const response = {
      name: 'admin-copy',
      label: 'Admin',
      scope_text: 'Admin scope',
      in_scope: ['admin console'],
      out_of_scope: ['finance'],
      created_at: null,
      updated_at: '2026-01-01T00:00:00Z',
      source_profile_id: 'admin',
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(response), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await cloneProfile('admin', { name: 'admin-copy' });

    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://focus.test/api/v1/oracle/scope/profiles/admin/clone'
    );
    const request = fetchMock.mock.calls[0][1] as RequestInit;
    expect(request.method).toBe('POST');
    expect(JSON.parse(String(request.body))).toEqual({ name: 'admin-copy' });
    expect(result).toEqual(response);
  });

  it('cloneProfile surfaces the field-level detail on a 400', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          detail: { field: 'name', message: 'profile admin-copy already exists' },
        }),
        { status: 400 }
      )
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(cloneProfile('admin', { name: 'admin-copy' })).rejects.toThrow(
      'profile admin-copy already exists'
    );
  });
});

describe('Scope profile schema validation errors (COM-949)', () => {
  const PROFILE = {
    name: 'work',
    label: 'Work',
    scope_text: 'Work scope',
    in_scope: ['platform'],
    out_of_scope: ['finance'],
    business_intent: {
      product: 'Workflow automation',
      audience: 'Operations teams',
      goals: ['Reduce manual work'],
      outcomes: ['Faster handoffs'],
    },
    created_at: null,
    updated_at: '2026-01-01T00:00:00Z',
  };

  const validationDetail = {
    message: 'profile name must start with a lowercase letter or digit',
    field: 'name',
    schema_version: 1,
    errors: [
      {
        field: 'name',
        code: 'invalid_value',
        message: 'profile name must start with a lowercase letter or digit',
      },
      {
        field: 'out_of_scope',
        code: 'cross_field',
        message: "out_of_scope entry 'platform' also appears in in_scope",
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('createProfile POSTs the payload to the profiles collection', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(PROFILE), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await createProfile({
      name: 'work',
      scope_text: 'Work scope',
      business_intent: PROFILE.business_intent,
    });

    expect(fetchMock.mock.calls[0][0]).toBe('https://focus.test/api/v1/oracle/scope/profiles');
    const request = fetchMock.mock.calls[0][1] as RequestInit;
    expect(request.method).toBe('POST');
    expect(JSON.parse(String(request.body))).toEqual({
      name: 'work',
      scope_text: 'Work scope',
      business_intent: PROFILE.business_intent,
    });
    expect(result).toEqual(PROFILE);
  });

  it('createProfile throws a ScopePayloadError carrying field errors on a 422', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ detail: validationDetail }), { status: 422 })
      );
    vi.stubGlobal('fetch', fetchMock);

    const error = await createProfile({ name: 'Bad Name' }).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(ScopePayloadError);
    const payloadError = error as ScopePayloadError;
    expect(payloadError.message).toBe(validationDetail.message);
    expect(payloadError.field).toBe('name');
    expect(payloadError.schemaVersion).toBe(1);
    expect(payloadError.errors).toEqual(validationDetail.errors);
  });

  it('updateProfile PUTs to the encoded profile name', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(PROFILE), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await updateProfile('work copy', {
      label: 'Work',
      business_intent: PROFILE.business_intent,
    });

    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://focus.test/api/v1/oracle/scope/profiles/work%20copy'
    );
    const request = fetchMock.mock.calls[0][1] as RequestInit;
    expect(request.method).toBe('PUT');
    expect(JSON.parse(String(request.body))).toEqual({
      label: 'Work',
      business_intent: PROFILE.business_intent,
    });
    expect(result).toEqual(PROFILE);
  });

  it('updateAllocations surfaces structured field errors from a 422', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          detail: {
            message: 'allocations must sum to exactly 100 (got 99)',
            field: 'allocations',
            schema_version: 1,
            errors: [
              {
                field: 'allocations',
                code: 'cross_field',
                message: 'allocations must sum to exactly 100 (got 99)',
              },
            ],
          },
        }),
        { status: 422 }
      )
    );
    vi.stubGlobal('fetch', fetchMock);

    const error = await updateAllocations({
      admin: 20,
      vimalmenon: 30,
      completeautomate: 49,
    }).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(ScopePayloadError);
    expect((error as ScopePayloadError).errors[0].field).toBe('allocations');
    expect((error as ScopePayloadError).message).toBe(
      'allocations must sum to exactly 100 (got 99)'
    );
  });

  it('falls back to a generic message when the error body is not JSON', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('nope', { status: 502 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(createProfile({ name: 'work' })).rejects.toThrow(
      'Failed to create scope profile: 502'
    );
  });

  it('keeps a plain string detail from legacy 400 responses', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ detail: 'profile work already exists' }), { status: 400 })
      );
    vi.stubGlobal('fetch', fetchMock);

    await expect(createProfile({ name: 'work' })).rejects.toThrow('profile work already exists');
  });
});
