import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getAnalytics, type AnalyticsSummary } from '../lib/helios';
import Analytics from './Analytics';

vi.mock('../lib/helios', () => ({ getAnalytics: vi.fn() }));

beforeEach(() => {
  vi.mocked(getAnalytics).mockReset();
});

afterEach(cleanup);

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

describe('Analytics', () => {
  it('shows a three-row skeleton while analytics is loading', async () => {
    let resolve!: (value: AnalyticsSummary) => void;
    const pending = new Promise<AnalyticsSummary>((done) => {
      resolve = done;
    });
    vi.mocked(getAnalytics).mockReturnValue(pending);

    render(<Analytics />);

    const loading = screen.getByRole('status', { name: 'Loading analytics' });
    expect(loading.getAttribute('aria-busy')).toBe('true');
    expect(loading.querySelectorAll('.animate-pulse')).toHaveLength(3);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(getAnalytics).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolve(summary());
    });
    await waitFor(() =>
      expect(screen.queryByRole('status', { name: 'Loading analytics' })).toBeNull()
    );
  });

  it('shows an error and loads analytics on retry', async () => {
    vi.mocked(getAnalytics).mockRejectedValue(new Error('analytics down'));

    render(<Analytics />);

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Unable to load analytics. Try again.'
    );
    expect(screen.queryByRole('status', { name: 'Loading analytics' })).toBeNull();

    vi.mocked(getAnalytics).mockResolvedValue(summary({ response_time_ms: 120 }));
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('120 ms')).toBeTruthy();
    expect(getAnalytics).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows an empty note when there are no monthly leads', async () => {
    vi.mocked(getAnalytics).mockResolvedValue(summary());

    render(<Analytics />);

    const note = await screen.findByText('No monthly lead data yet.');
    expect(note.getAttribute('role')).toBe('status');
    expect(screen.queryByTestId('leads-per-month-chart')).toBeNull();
  });

  it('shows metrics, the monthly chart, and degraded sources', async () => {
    vi.mocked(getAnalytics).mockResolvedValue(
      summary({
        response_time_ms: 120,
        lead_response_time_hours: 2.5,
        portfolio_value: 1234.5,
        portfolio_currency: 'EUR',
        generated_at: '2026-12-01T00:00:00Z',
        leads_per_month: [
          { month: '2026-11', count: 2 },
          { month: '2026-12', count: 4 },
        ],
        degraded: ['pythia'],
      })
    );

    render(<Analytics />);

    expect(await screen.findByText('120 ms')).toBeTruthy();
    expect(screen.getByText('2.5 h')).toBeTruthy();
    expect(screen.getByText('1,234.50 EUR')).toBeTruthy();
    const chart = screen.getByRole('img', { name: 'Leads per month chart' });
    expect(chart).toBe(screen.getByTestId('leads-per-month-chart'));
    expect(within(chart).getByText('2026-11')).toBeTruthy();
    expect(within(chart).getByText('2')).toBeTruthy();
    expect(within(chart).getByText('2026-12')).toBeTruthy();
    expect(within(chart).getByText('4')).toBeTruthy();
    expect(screen.getByText('pythia')).toBeTruthy();
    expect(screen.getByText('Generated at: 2026-12-01T00:00:00Z')).toBeTruthy();
  });
});
