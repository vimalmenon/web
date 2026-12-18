import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ status: 'authenticated', isAdmin: true }),
}));
vi.mock('../context/HeliosDataContext', () => ({
  useHeliosData: () => ({ fetchLeadDetail: vi.fn() }),
  HeliosDataProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
vi.mock('../context/ProductOwnerDataContext', () => ({
  ProductOwnerDataProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
vi.mock('../components/AppShell', () => ({
  default: ({ children }: { children: ReactNode }) => <div data-testid="app-shell">{children}</div>,
}));
vi.mock('../lib/telemetry', () => ({ trackEvent: vi.fn() }));
vi.mock('../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/api')>();
  return { ...actual, fetchAnalytics: vi.fn() };
});

import App from '../App';
import Analytics from './Analytics';
import AnalyticsContent from '../components/Analytics';
import { fetchAnalytics } from '../lib/api';
import type { AnalyticsSummary } from '../lib/api';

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

beforeEach(() => {
  vi.mocked(fetchAnalytics).mockReset();
});

describe('Analytics page shell', () => {
  it('renders the PageHeader title and Card shell when navigating to /analytics', () => {
    render(
      <MemoryRouter initialEntries={['/analytics']}>
        <App />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Analytics' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Business analytics' })).toBeTruthy();
    expect(
      screen.getByText('Business analytics for leads, response time, and portfolio value.')
    ).toBeTruthy();
    expect(screen.getByTestId('app-shell').textContent).toContain('Analytics');
  });

  it('composes the shell from the shared PageHeader and Card primitives', () => {
    const { container } = render(<Analytics />);

    expect(container.querySelector('h1')?.textContent).toBe('Analytics');
    const card = container.querySelector('section');
    expect(card?.className).toContain('rounded-card');
    expect(card?.textContent).toContain('Business analytics');
  });
});

describe('Analytics page states', () => {
  it('covers the loading state with a Skeleton while the request is pending', async () => {
    let resolveAnalytics!: (value: AnalyticsSummary) => void;
    const pending = new Promise<AnalyticsSummary>((resolve) => {
      resolveAnalytics = resolve;
    });
    vi.mocked(fetchAnalytics).mockReturnValue(pending);

    render(<AnalyticsContent />);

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

  it('covers the empty state with an EmptyNote when no monthly lead data is returned', async () => {
    vi.mocked(fetchAnalytics).mockResolvedValue(summary());

    render(<AnalyticsContent />);

    await screen.findByText('No monthly lead data yet.');
    expect(screen.getByRole('heading', { name: 'Leads per month' })).toBeTruthy();
    expect(screen.queryByTestId('leads-per-month-chart')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('covers the error state with an ErrorNote when the API client rejects', async () => {
    vi.mocked(fetchAnalytics).mockRejectedValue(new Error('analytics down'));

    render(<AnalyticsContent />);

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

  it('covers the populated state with KPI values, chart markup and degraded badges', async () => {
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

    render(<AnalyticsContent />);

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
});
