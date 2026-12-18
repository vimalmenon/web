import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('aws-amplify/auth', () => ({ fetchAuthSession: vi.fn() }));

import { fetchAuthSession } from 'aws-amplify/auth';
import {
  fetchAnalytics as fetchAnalyticsFromApi,
  fetchLeadsPerMonthSeries,
  fetchPortfolioValueSeries,
  fetchResponseTimeSeries,
} from './api';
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

describe('analytics series helpers', () => {
  beforeEach(() => {
    vi.mocked(fetchAuthSession).mockResolvedValue({});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.mocked(fetchAuthSession).mockReset();
  });

  it('unwraps ListResponse items into typed arrays for all three analytics series', async () => {
    const payload = {
      leads_per_month: {
        items: [
          { month: '2026-11', count: 2 },
          { month: '2026-12', count: 1 },
        ],
      },
      response_time_ms: {
        items: [
          { label: '2026-11', value: 250 },
          { label: '2026-12', value: 300 },
        ],
      },
      portfolio_value: {
        items: [
          { label: '2026-11', value: 1000.5 },
          { label: '2026-12', value: 1234.5 },
        ],
      },
    };

    for (const [fetchSeries, items] of [
      [fetchLeadsPerMonthSeries, payload.leads_per_month.items],
      [fetchResponseTimeSeries, payload.response_time_ms.items],
      [fetchPortfolioValueSeries, payload.portfolio_value.items],
    ] as const) {
      const fetchMock = stubFetch(payload);
      const result = await fetchSeries();

      expect(Array.isArray(result)).toBe(true);
      expect(result).toEqual(items);
      expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
        `${API_BASE}/api/v1/analytics`,
        expect.objectContaining({ method: 'GET' })
      );
    }
  });

  it('returns empty arrays for missing or malformed items fields instead of throwing', async () => {
    for (const payload of [
      {},
      {
        leads_per_month: { items: 'bad' },
        response_time_ms: { items: null },
        portfolio_value: { items: {} },
      },
    ]) {
      for (const fetchSeries of [
        fetchLeadsPerMonthSeries,
        fetchResponseTimeSeries,
        fetchPortfolioValueSeries,
      ]) {
        stubFetch(payload);
        await expect(fetchSeries()).resolves.toEqual([]);
      }
    }
  });

  it('wraps scalar response time and portfolio values as single-point series', async () => {
    const payload = { response_time_ms: 250, portfolio_value: 1234.5 };
    stubFetch(payload);
    expect(await fetchResponseTimeSeries()).toEqual([{ label: 'response_time_ms', value: 250 }]);

    stubFetch(payload);
    expect(await fetchPortfolioValueSeries()).toEqual([
      { label: 'portfolio_value', value: 1234.5 },
    ]);
  });

  it('normalizes alternate fields in bare arrays and drops malformed points', async () => {
    stubFetch({
      items: [{ period: '2026-12', value: '2' }, { month: '2026-11', count: 'Infinity' }, null],
    });
    expect(await fetchLeadsPerMonthSeries()).toEqual([{ month: '2026-12', count: 2 }]);

    stubFetch({
      response_time: [250, { date: '2026-12', response_time_ms: '300' }, { value: '' }],
    });
    expect(await fetchResponseTimeSeries()).toEqual([
      { label: '', value: 250 },
      { label: '2026-12', value: 300 },
    ]);

    stubFetch({ portfolio: [{ amount: '1234.5' }, { value: false }, 'bad'] });
    expect(await fetchPortfolioValueSeries()).toEqual([
      { label: 'portfolio_value', value: 1234.5 },
    ]);
  });
});
