import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { DashboardPage } from './DashboardPage';
import type { SelfHealth } from '../lib/helios';

const healthMock = vi.hoisted(() => ({ current: null as SelfHealth | null }));

vi.mock('../hooks/useSelfHealth', () => ({
  useSelfHealth: () => ({
    health: healthMock.current,
    loading: false,
    error: null,
    lastUpdated: Date.now(),
    refresh: vi.fn(),
  }),
}));

vi.mock('../context/ProductOwnerDataContext', () => ({
  useProductOwnerData: () => ({
    backlog: [],
    error: false,
    loadingBacklog: false,
    refreshBacklog: vi.fn().mockResolvedValue(undefined),
  }),
}));

vi.mock('../lib/storyFeatures', () => ({
  useStoryFeatures: () => ({ featureFor: () => 'Product Owner' }),
}));

vi.mock('../lib/helios', () => ({
  apiHeaders: vi.fn().mockResolvedValue({}),
  freshness: vi.fn().mockReturnValue({ label: 'just now', stale: false }),
  generateDigest: vi.fn().mockResolvedValue({ digest: '', created_at: null }),
  getInProgress: vi.fn().mockResolvedValue({ items: [], computed_at: null, stale: false }),
  getLatestDigest: vi.fn().mockResolvedValue({ digest: '', created_at: null }),
  getLeadStageCounts: vi.fn().mockResolvedValue({
    counts: { discovery: 2, contacted: 1, qualified: 1, won: 0, not_interested: 0 },
    total: 4,
  }),
  getStorySpecs: vi.fn().mockResolvedValue(null),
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

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((media: string) => ({
      matches: false,
      media,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

beforeEach(() => {
  healthMock.current = HEALTHY;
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
  vi.unstubAllGlobals();
});

describe('DashboardPage self-monitoring', () => {
  const renderPage = () =>
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

  it('shows service healthy and dependencies ok', async () => {
    healthMock.current = HEALTHY;
    renderPage();

    await screen.findByText(/Service healthy/);
    expect(screen.getByText(/Dependencies OK/)).toBeTruthy();
  });

  it('deep-links each KPI to metrics', async () => {
    healthMock.current = HEALTHY;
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
});
