import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/api')>();
  return { ...actual, fetchAnalytics: vi.fn() };
});

import { fetchAnalytics } from '../lib/api';
import type { AnalyticsSummary } from '../lib/api';
import Analytics from './Analytics';

function summary(overrides: Partial<AnalyticsSummary> = {}): AnalyticsSummary {
  return {
    leads_per_month: [],
    response_time_ms: null,
    lead_response_time_hours: null,
    portfolio_value: null,
    portfolio_currency: 'EUR',
    generated_at: '',
    degraded: [],
    ...overrides,
  };
}

beforeEach(() => {
  vi.mocked(fetchAnalytics).mockReset();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Analytics', () => {
  it('renders a Skeleton while the analytics request is loading', async () => {
    let resolveAnalytics!: (value: AnalyticsSummary) => void;
    const pending = new Promise<AnalyticsSummary>((resolve) => {
      resolveAnalytics = resolve;
    });
    vi.mocked(fetchAnalytics).mockReturnValue(pending);

    render(<Analytics />);

    const loading = screen.getByRole('status', { name: 'Loading analytics' });
    expect(loading.getAttribute('aria-busy')).toBe('true');
    expect(loading.querySelectorAll('.animate-pulse')).toHaveLength(3);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(fetchAnalytics).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveAnalytics(summary());
    });
    await waitFor(() =>
      expect(screen.queryByRole('status', { name: 'Loading analytics' })).toBeNull()
    );
  });

  it('renders an ErrorNote with Retry when the API client rejects', async () => {
    vi.mocked(fetchAnalytics).mockRejectedValue(new Error('analytics down'));

    render(<Analytics />);

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Unable to load analytics. Try again.');
    expect(screen.queryByRole('status', { name: 'Loading analytics' })).toBeNull();
    expect(fetchAnalytics).toHaveBeenCalledTimes(1);

    vi.mocked(fetchAnalytics).mockResolvedValue(
      summary({
        response_time_ms: 120,
        leads_per_month: [{ month: '2026-12', count: 4 }],
      })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await screen.findByText('120 ms');
    expect(fetchAnalytics).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('renders an EmptyNote when no monthly lead data is returned', async () => {
    vi.mocked(fetchAnalytics).mockResolvedValue(summary());

    render(<Analytics />);

    await screen.findByText('No monthly lead data yet.');
    expect(screen.getByRole('heading', { name: 'Leads per month' })).toBeTruthy();
    expect(screen.queryByTestId('leads-per-month-chart')).toBeNull();
  });

  it('renders KPI values, the monthly leads chart and degraded badges when populated', async () => {
    vi.mocked(fetchAnalytics).mockResolvedValue(
      summary({
        leads_per_month: [
          { month: '2026-11', count: 2 },
          { month: '2026-12', count: 4 },
        ],
        response_time_ms: 250,
        lead_response_time_hours: 1.5,
        portfolio_value: 1234.5,
        portfolio_currency: 'EUR',
        generated_at: '2026-12-17T00:00:00+00:00',
        degraded: ['portfolio'],
      })
    );

    render(<Analytics />);

    await screen.findByText('250 ms');
    expect(screen.getByText('1.5 h')).toBeTruthy();
    expect(screen.getByText('1,234.50 EUR')).toBeTruthy();
    const chart = screen.getByTestId('leads-per-month-chart');
    expect(chart.getAttribute('role')).toBe('img');
    expect(chart.getAttribute('aria-label')).toBe('Leads per month chart');
    expect(chart.textContent).toContain('2026-11');
    expect(chart.textContent).toContain('2026-12');
    expect(chart.textContent).toContain('4');
    expect(screen.getByText('portfolio')).toBeTruthy();
    expect(screen.getByText('Generated at 2026-12-17T00:00:00+00:00')).toBeTruthy();
  });

  it('renders EmptyNote from ui/* when the API returns an empty ListResponse items array', async () => {
    const actual = await vi.importActual<typeof import('../lib/api')>('../lib/api');
    vi.mocked(fetchAnalytics).mockImplementation(actual.fetchAnalytics);
    const fetchMock = vi.fn<typeof fetch>();
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ items: [] }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    render(<Analytics />);

    const empty = await screen.findByText('No monthly lead data yet.');
    expect(empty.tagName).toBe('P');
    expect(empty.getAttribute('role')).toBe('status');
    expect(empty.className).toContain('border-dashed');
    await waitFor(() =>
      expect(screen.queryByRole('status', { name: 'Loading analytics' })).toBeNull()
    );
    expect(screen.queryByTestId('leads-per-month-chart')).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/v1\/analytics$/),
      expect.objectContaining({ method: 'GET' })
    );
  });

  it('renders chart markup when the API returns populated ListResponse items', async () => {
    const actual = await vi.importActual<typeof import('../lib/api')>('../lib/api');
    vi.mocked(fetchAnalytics).mockImplementation(actual.fetchAnalytics);
    const payload = {
      items: [
        { month: '2026-11', count: 2 },
        { month: '2026-12', count: 4 },
      ],
      response_time_ms: 250,
      lead_response_time_hours: 1.5,
      portfolio_value: 1234.5,
      portfolio_currency: 'EUR',
      generated_at: '2026-12-17T00:00:00+00:00',
      degraded: ['portfolio'],
    };
    const fetchMock = vi.fn<typeof fetch>();
    fetchMock.mockResolvedValue(new Response(JSON.stringify(payload), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    render(<Analytics />);

    await screen.findByText('250 ms');
    const chart = screen.getByTestId('leads-per-month-chart');
    expect(chart.getAttribute('role')).toBe('img');
    expect(chart.getAttribute('aria-label')).toBe('Leads per month chart');
    expect(chart.textContent).toContain('2026-11');
    expect(chart.textContent).toContain('2026-12');
    expect(chart.textContent).toContain('4');
    expect(screen.getByText('1.5 h')).toBeTruthy();
    expect(screen.getByText('1,234.50 EUR')).toBeTruthy();
    expect(screen.getByText('portfolio')).toBeTruthy();
    expect(screen.getByText('Generated at 2026-12-17T00:00:00+00:00')).toBeTruthy();
    expect(screen.queryByText('No monthly lead data yet.')).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/v1\/analytics$/),
      expect.objectContaining({ method: 'GET' })
    );
  });
});
