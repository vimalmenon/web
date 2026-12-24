import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DashboardPage } from './DashboardPage';
import { ACTIVE_PROFILE_STORAGE_KEY, storeProfile } from '../lib/activeProfile';
import { getLatestDigest, type SelfHealth } from '../lib/helios';

const healthMock = vi.hoisted(() => ({ current: null as SelfHealth | null }));

vi.mock('../lib/oracle', () => ({
  listScopeChangeRequests: vi.fn().mockResolvedValue([]),
}));

vi.mock('../hooks/useSelfHealth', () => ({
  useSelfHealth: () => ({
    health: healthMock.current,
    loading: false,
    error: null,
  }),
}));

vi.mock('../lib/helios', () => ({
  apiHeaders: vi.fn().mockResolvedValue({}),
  freshness: vi.fn().mockReturnValue({ label: 'just now', stale: false }),
  generateDigest: vi.fn().mockResolvedValue({ digest: 'New morning summary', topics: [] }),
  getLatestDigest: vi.fn(),
  getLeadStageCounts: vi.fn().mockResolvedValue({
    counts: { discovery: 2, contacted: 1, qualified: 1, won: 0, not_interested: 0 },
    total: 4,
  }),
}));

const HEALTHY: SelfHealth = {
  service: 'hestia',
  status: 'healthy',
  version: 'abc123',
  uptime_seconds: 3600,
  memory_rss_mb: 120,
  pid: 1,
  dependencies: [
    { name: 'clio', status: 'up', latency_ms: 5, error: null },
    { name: 'pythia', status: 'up', latency_ms: 8, error: null },
    { name: 'athena', status: 'up', latency_ms: 6, error: null },
  ],
  metrics: [
    {
      key: 'error_rate',
      label: 'Error rate',
      unit: '%',
      value: 0.0,
      warn: 0.01,
      critical: 0.05,
      direction: 'up',
      status: 'healthy',
    },
    {
      key: 'latency',
      label: 'Latency',
      unit: 'ms',
      value: 40,
      warn: 200,
      critical: 500,
      direction: 'up',
      status: 'healthy',
    },
  ],
  checked_at: new Date().toISOString(),
};

const DEP_DOWN_BUT_SERVICE_HEALTHY: SelfHealth = {
  ...HEALTHY,
  status: 'degraded',
  dependencies: [
    { name: 'clio', status: 'up', latency_ms: 5, error: null },
    { name: 'pythia', status: 'down', latency_ms: null, error: 'conn refused' },
    { name: 'athena', status: 'up', latency_ms: 6, error: null },
  ],
};

const renderPage = () =>
  render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>
  );

beforeEach(() => {
  healthMock.current = HEALTHY;
  vi.mocked(getLatestDigest).mockReset().mockResolvedValue(null);
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ nodes: [] }),
    })
  );
});

afterEach(() => {
  cleanup();
  localStorage.removeItem(ACTIVE_PROFILE_STORAGE_KEY);
  vi.unstubAllGlobals();
});

describe('DashboardPage self-monitoring', () => {
  it('shows service healthy and dependencies ok', async () => {
    renderPage();

    await screen.findByText(/Service healthy/);
    expect(screen.getByText(/Dependencies OK/)).toBeTruthy();
  });

  it('deep-links each KPI to metrics', async () => {
    renderPage();

    await screen.findByText(/Service healthy/);
    const links = screen
      .getAllByRole('link')
      .filter((link) => link.getAttribute('href') === '/metrics');

    expect(links.length).toBe(4);
  });

  it('distinguishes failing dependency from service outage', async () => {
    healthMock.current = DEP_DOWN_BUT_SERVICE_HEALTHY;
    renderPage();

    await screen.findByText(/Service healthy/);
    expect(screen.getByText(/Dependencies 2\/3/)).toBeTruthy();
    expect(screen.getAllByText(/pythia/).length).toBeGreaterThan(0);
    expect(screen.getByText(/pythia · down/)).toBeTruthy();
  });

  it('shows critical service health when a metric is critical', async () => {
    healthMock.current = {
      ...HEALTHY,
      metrics: [
        {
          key: 'error_rate',
          label: 'Error rate',
          unit: '%',
          value: 0.2,
          warn: 0.01,
          critical: 0.05,
          direction: 'up',
          status: 'critical',
        },
      ],
    };
    renderPage();

    await screen.findByText(/Service critical/);
  });

  it('shows a service warning while healthy dependencies still report latency', async () => {
    healthMock.current = {
      ...HEALTHY,
      uptime_seconds: 90_000,
      metrics: HEALTHY.metrics.map((metric) => ({ ...metric, status: 'warning' })),
      dependencies: [
        { name: 'clio', status: 'up', latency_ms: 0.5, error: null },
        { name: 'pythia', status: 'up', latency_ms: 1500, error: null },
        { name: 'athena', status: 'up', latency_ms: null, error: null },
      ],
    };
    renderPage();

    await screen.findByText(/Service warning/);
    expect(screen.getByText('Dependencies OK')).toBeTruthy();
    expect(screen.getByText('1d 1h')).toBeTruthy();
    expect(screen.getByText('clio · <1ms')).toBeTruthy();
    expect(screen.getByText('pythia · 1.5s')).toBeTruthy();
    expect(screen.getByText('athena · —')).toBeTruthy();
  });
});

describe('DashboardPage', () => {
  it('reloads the digest when the active profile changes and identifies all-profile totals', async () => {
    const { rerender } = renderPage();
    await screen.findByText(/No digest yet/);
    expect(getLatestDigest).toHaveBeenLastCalledWith('admin');

    storeProfile('vimalmenon');
    rerender(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );
    await screen.findByText(/No digest yet/);
    expect(screen.getByText('Showing Vimal Menon')).toBeTruthy();
    expect(screen.getByText(/All-profile totals/)).toBeTruthy();
    expect(getLatestDigest).toHaveBeenLastCalledWith('vimalmenon');
  });

  it('shows the scope change SLA card', async () => {
    renderPage();
    expect(await screen.findByRole('heading', { name: 'Scope change SLA' })).toBeTruthy();
    expect(await screen.findByText('No scope change requests yet.')).toBeTruthy();
  });

  it('omits Active Work while retaining the lead pipeline and cluster nodes', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      Response.json({
        nodes: [
          {
            name: 'homelab-01',
            cpu: '4 cores',
            cpu_used_m: 1000,
            cpu_percent: 25,
            memory: '8 GiB',
            memory_used: '6 GiB',
            memory_percent: 75,
            storage: '50 GiB',
            ready: true,
          },
        ],
      })
    );
    renderPage();

    expect(await screen.findByText('4 leads')).toBeTruthy();
    expect(await screen.findByRole('heading', { name: 'homelab-01' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: /Active Work/i })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Refresh Active Work' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'View backlog' })).toBeNull();
  });

  it('generates and displays a new daily digest', async () => {
    vi.mocked(getLatestDigest).mockResolvedValueOnce(null).mockResolvedValueOnce({
      digest: 'New morning summary',
      created_at: '2026-12-19T00:00:00Z',
    });
    renderPage();

    await screen.findByText(/No digest yet/);
    fireEvent.click(screen.getByRole('button', { name: 'Generate now' }));
    expect(await screen.findByText('New morning summary')).toBeTruthy();
  });

  it('searches service bookmarks within the selected category', async () => {
    renderPage();

    await screen.findByText('4 leads');
    expect(screen.getByRole('heading', { name: 'Service bookmarks' })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Admin Dashboard/ }).getAttribute('href')).toBe(
      'https://admin.completeautomate.com'
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Infra' }));
    expect(screen.queryByRole('link', { name: /Admin Dashboard/ })).toBeNull();

    fireEvent.change(screen.getByRole('textbox', { name: 'Search service bookmarks' }), {
      target: { value: 'dns' },
    });
    expect(screen.getByRole('link', { name: /Pi-hole/ })).toBeTruthy();
    expect(screen.queryByRole('link', { name: /ArgoCD/ })).toBeNull();
  });
});
