import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getHealthProbes, getServiceHistory } from '../lib/helios';
import ServicesOverviewPage from './ServicesOverviewPage';

vi.mock('../lib/helios', () => ({
  API_BASE: 'https://hestia.completeautomate.com',
  apiHeaders: vi.fn().mockResolvedValue({}),
  freshness: vi.fn(() => ({ label: 'just now', stale: false })),
  getServiceHistory: vi.fn(),
  getHealthProbes: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('ServicesOverviewPage synthetic dependency probes', () => {
  it('surfaces probe failure states', async () => {
    vi.mocked(getHealthProbes).mockResolvedValue({
      probes: [
        {
          name: 'clio',
          status: 'ok',
          latency_ms: 12.3,
          error: null,
          failure_state: null,
          checked_at: '2026-12-15T10:00:00Z',
        },
        {
          name: 'loki',
          status: 'fail',
          latency_ms: null,
          error: 'timed out',
          failure_state: 'timeout',
          checked_at: '2026-12-15T10:00:00Z',
        },
        {
          name: 'prometheus',
          status: 'fail',
          latency_ms: null,
          error: 'invalid config: empty URL',
          failure_state: 'invalid_config',
          checked_at: '2026-12-15T10:00:00Z',
        },
      ],
      status: 'degraded',
      checked_at: '2026-12-15T10:00:00Z',
    });

    render(
      <MemoryRouter>
        <ServicesOverviewPage />
      </MemoryRouter>
    );
    await screen.findByText('Synthetic Dependency Probes');

    expect(screen.getByText('timeout')).toBeTruthy();
    expect(screen.getByText('invalid_config')).toBeTruthy();
    expect(screen.getAllByText('ok').length).toBeGreaterThan(0);
    expect(screen.getByText('timed out')).toBeTruthy();
    await waitFor(() => expect(vi.mocked(getHealthProbes)).toHaveBeenCalled());
  });

  it('shows empty state when no probe data', async () => {
    vi.mocked(getHealthProbes).mockResolvedValue({
      probes: [],
      status: 'ok',
      checked_at: '',
    });

    render(
      <MemoryRouter>
        <ServicesOverviewPage />
      </MemoryRouter>
    );
    await screen.findByText('No probe data yet.');
  });

  it('renders service status cards and opens the history modal', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          services: [
            {
              name: 'clio',
              status: 'up',
              latency_ms: 5.2,
              error: null,
              checked_at: '2026-12-15T10:00:00Z',
              version: 'abc1234',
            },
            {
              name: 'hestia',
              status: 'down',
              latency_ms: null,
              error: 'Connection timed out',
              checked_at: '2026-12-15T10:00:00Z',
              version: '',
            },
          ],
        }),
      })
    );
    vi.mocked(getServiceHistory).mockResolvedValue({
      name: 'clio',
      timeline: [{ ts: Date.now() / 1000, up: 1 }],
      restarts: 2,
      errors: 1,
    });
    vi.mocked(getHealthProbes).mockResolvedValue({ probes: [], status: 'ok', checked_at: '' });

    render(
      <MemoryRouter>
        <ServicesOverviewPage />
      </MemoryRouter>
    );

    await screen.findByText('Clio');
    expect(screen.getByText('Hestia')).toBeTruthy();

    fireEvent.click(screen.getByText('Clio'));
    await screen.findByText('24h up / down');
    expect(screen.getByText('Restarts (24h)')).toBeTruthy();
  });

  it('renders the portfolio related link when probes fail', async () => {
    vi.mocked(getHealthProbes).mockResolvedValue({
      probes: [],
      status: 'ok',
      checked_at: '',
    });

    render(
      <MemoryRouter>
        <ServicesOverviewPage />
      </MemoryRouter>
    );

    await screen.findByText('Portfolio');
    const link = screen.getByRole('link', { name: 'Portfolio' });
    expect(link).toBeTruthy();
    expect(link.getAttribute('href')).toBe('/portfolio');
  });
});
