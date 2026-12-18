import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('aws-amplify/auth', () => ({ fetchAuthSession: vi.fn() }));

import { fetchAuthSession } from 'aws-amplify/auth';
import { fetchAnalytics as fetchAnalyticsFromApi } from './api';
import { API_BASE, fetchAnalytics, getAnalytics } from './helios';

const defaults = {
  leads_per_month: [],
  response_time_ms: null,
  lead_response_time_hours: null,
  portfolio_value: null,
  portfolio_currency: 'EUR',
  generated_at: '',
  degraded: [],
};

function stubFetch(payload: object, status = 200) {
  const fetchMock = vi.fn<typeof fetch>();
  fetchMock.mockResolvedValue(new Response(JSON.stringify(payload), { status }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('getAnalytics', () => {
  beforeEach(() => {
    vi.mocked(fetchAuthSession).mockResolvedValue({});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.mocked(fetchAuthSession).mockReset();
  });

  it('fetches the Hestia analytics endpoint with auth header and maps full payload', async () => {
    vi.mocked(fetchAuthSession).mockResolvedValue({
      tokens: { accessToken: { payload: {}, toString: () => 'token-123' } },
    });
    const payload = {
      leads_per_month: [
        { month: '2026-11', count: 2 },
        { month: '2026-12', count: 1 },
      ],
      response_time_ms: 250,
      lead_response_time_hours: 1.75,
      portfolio_value: 1234.57,
      portfolio_currency: 'EUR',
      generated_at: '2026-12-17T00:00:00+00:00',
      degraded: ['portfolio'],
    };
    const fetchMock = stubFetch(payload);

    expect(await getAnalytics()).toEqual(payload);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE}/api/v1/analytics`,
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({ Authorization: 'Bearer token-123' }),
      })
    );
  });

  it('unwraps leads_per_month {items} envelope', async () => {
    const items = [{ month: '2026-10', count: 4 }];
    stubFetch({
      leads_per_month: { items },
      response_time_ms: null,
      lead_response_time_hours: null,
      portfolio_value: null,
    });

    expect(await getAnalytics()).toEqual({ ...defaults, leads_per_month: items });
  });

  it('fetches analytics through the admin API and returns monthly leads as an array', async () => {
    const items = [
      { month: '2026-11', count: 2 },
      { month: '2026-12', count: 1 },
    ];
    const fetchMock = stubFetch({
      leads_per_month: { items },
      response_time_ms: 250,
      lead_response_time_hours: 1.5,
      portfolio_value: 1000,
      portfolio_currency: 'EUR',
      generated_at: '2026-12-01T00:00:00Z',
      degraded: [],
    });

    const result = await fetchAnalyticsFromApi();

    expect(Array.isArray(result.leads_per_month)).toBe(true);
    expect(result.leads_per_month).toEqual(items);
    expect(result.response_time_ms).toBe(250);
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE}/api/v1/analytics`,
      expect.objectContaining({ method: 'GET' })
    );
  });

  it('unwraps top-level items fallback when leads_per_month is missing', async () => {
    const items = [{ month: '2026-09', count: 1 }];
    stubFetch({
      items,
      generated_at: 'g',
      degraded: ['leads', 42, null],
      response_time_ms: 'bad',
      portfolio_value: null,
    });

    expect(await getAnalytics()).toEqual({
      ...defaults,
      leads_per_month: items,
      generated_at: 'g',
      degraded: ['leads'],
    });
  });

  it.each([
    ['missing', {}],
    ['malformed', { leads_per_month: 'bad', degraded: 'bad', portfolio_currency: '' }],
  ])('returns safe defaults for %s payload fields', async (_label, payload) => {
    stubFetch(payload);

    expect(await getAnalytics()).toEqual(defaults);
  });

  it.each([500, 401])('rejects on non-2xx response (%i)', async (status) => {
    stubFetch({}, status);

    await expect(getAnalytics()).rejects.toThrow(`Analytics request failed: ${status}`);
  });

  it('fetchAnalytics is an alias for getAnalytics', () => {
    expect(fetchAnalytics).toBe(getAnalytics);
  });
});
