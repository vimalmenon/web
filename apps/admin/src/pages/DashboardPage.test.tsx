import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { DashboardPage } from './DashboardPage';
import { getInProgress, getStorySpecs } from '../lib/helios';
import type { BacklogItem, InProgressResponse, SelfHealth } from '../lib/helios';

const healthMock = vi.hoisted(() => ({ current: null as SelfHealth | null }));
const backlogMock = vi.hoisted(() => ({
  backlog: [] as (Pick<BacklogItem, 'identifier'> & Partial<BacklogItem>)[],
  error: false,
  refreshBacklog: vi.fn().mockResolvedValue(undefined),
}));
let visibilityState: DocumentVisibilityState = 'visible';

const setVisibility = (state: DocumentVisibilityState) => {
  visibilityState = state;
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => visibilityState,
  });
};

const flushUpdates = async () => {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
};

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
  useProductOwnerData: () => backlogMock,
}));

vi.mock('../lib/storyFeatures', () => ({
  useStoryFeatures: () => ({ featureFor: () => 'Product Owner' }),
}));

vi.mock('../lib/helios', () => ({
  apiHeaders: vi.fn().mockResolvedValue({}),
  freshness: vi.fn().mockReturnValue({ label: 'just now', stale: false }),
  generateDigest: vi.fn().mockResolvedValue({ digest: '', created_at: null }),
  getInProgress: vi.fn(),
  getLatestDigest: vi.fn().mockResolvedValue({ digest: '', created_at: null }),
  getLeadStageCounts: vi.fn().mockResolvedValue({
    counts: { discovery: 2, contacted: 1, qualified: 1, won: 0, not_interested: 0 },
    total: 4,
  }),
  getStorySpecs: vi.fn(),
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
  backlogMock.backlog = [];
  backlogMock.error = false;
  backlogMock.refreshBacklog.mockClear();
  vi.mocked(getInProgress).mockResolvedValue({ items: [], computed_at: null, stale: false });
  vi.mocked(getStorySpecs).mockReset();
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
  vi.useRealTimers();
  setVisibility('visible');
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

describe('DashboardPage active work', () => {
  const renderPage = () =>
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

  it('lists In Progress stories from the snapshot', async () => {
    vi.mocked(getInProgress).mockResolvedValue({
      items: [
        {
          identifier: 'COM-123',
          title: 'Urgent story',
          state: 'In Progress',
          priority: 1,
          parent: null,
          url: 'https://linear.app/completeautomate/issue/COM-123/urgent-story',
          agent: null,
          started_at: null,
        },
        {
          identifier: 'COM-124',
          title: 'High story',
          state: 'In Progress',
          priority: 2,
          parent: null,
          url: null,
          agent: 'homelab',
          started_at: null,
        },
      ],
      computed_at: new Date().toISOString(),
      stale: false,
    });

    renderPage();

    await screen.findByText(/Urgent story/);
    expect(screen.getByText(/High story/)).toBeTruthy();
  });

  it('shows matching backlog dates and prefers the snapshot start date', async () => {
    backlogMock.backlog = [
      {
        identifier: 'COM-123',
        created_at: '2026-01-01T00:00:00Z',
        started_at: '2026-01-02T00:00:00Z',
      },
      {
        identifier: 'COM-124',
        created_at: '2026-02-01T00:00:00Z',
        started_at: '2026-02-02T00:00:00Z',
      },
    ];
    vi.mocked(getInProgress).mockResolvedValue({
      items: [
        { identifier: 'COM-123', title: 'First story', started_at: '2026-01-03T00:00:00Z' },
        { identifier: 'COM-124', title: 'Second story', started_at: null },
        { identifier: 'COM-125', title: 'Undated story' },
      ],
    });

    renderPage();

    const first = (await screen.findByText('First story')).closest('li')!;
    const second = screen.getByText('Second story').closest('li')!;
    const undated = screen.getByText('Undated story').closest('li')!;
    expect(within(first).getByText(new Date('2026-01-01T00:00:00Z').toLocaleString())).toBeTruthy();
    expect(within(first).getByText(new Date('2026-01-03T00:00:00Z').toLocaleString())).toBeTruthy();
    expect(
      within(second).getByText(new Date('2026-02-01T00:00:00Z').toLocaleString())
    ).toBeTruthy();
    expect(
      within(second).getByText(new Date('2026-02-02T00:00:00Z').toLocaleString())
    ).toBeTruthy();
    expect(within(undated).queryByText(/Created|Started/)).toBeNull();
  });

  it('expands a story with read-only backlog details and specs', async () => {
    backlogMock.backlog = [
      { identifier: 'COM-123', description: 'Story description', labels: ['Backend'] },
    ];
    vi.mocked(getInProgress).mockResolvedValue({
      items: [{ identifier: 'COM-123', title: 'Active story', state: 'In Progress' }],
    });
    vi.mocked(getStorySpecs).mockResolvedValue({
      identifier: 'COM-123',
      acceptance_criteria: 'Acceptance details',
      test_notes: 'Test details',
      copilot_prompt: '',
      blocked_by: [],
      test_evidence: [],
      started_at: null,
      completed_at: null,
    });

    renderPage();
    const story = await screen.findByRole('button', { name: /COM-123.*Active story/ });
    expect(story.getAttribute('aria-expanded')).toBe('false');
    expect(within(story).getByText('Product Owner')).toBeTruthy();
    expect(within(story).getByText('Backend')).toBeTruthy();
    fireEvent.click(story);
    expect(story.getAttribute('aria-expanded')).toBe('true');
    expect(await screen.findByText('Acceptance details')).toBeTruthy();
    expect(screen.getByText('Story description')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Save specs' })).toBeNull();
    expect(screen.getByRole('link', { name: 'View in backlog' }).getAttribute('href')).toBe(
      '/stories/backlog'
    );
    fireEvent.click(story);
    expect(story.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('Story description')).toBeNull();
  });

  it('reports missing backlog details and retries failed specs', async () => {
    vi.mocked(getInProgress).mockResolvedValue({
      items: [{ identifier: 'COM-123', title: 'Active story' }],
    });
    vi.mocked(getStorySpecs).mockRejectedValueOnce(new Error('unavailable')).mockResolvedValueOnce({
      identifier: 'COM-123',
      acceptance_criteria: 'Recovered specs',
      test_notes: '',
      copilot_prompt: '',
      blocked_by: [],
      test_evidence: [],
      started_at: null,
      completed_at: null,
    });

    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: /COM-123.*Active story/ }));
    expect(screen.getByText('Story details are unavailable in the backlog data.')).toBeTruthy();
    expect(await screen.findByText('Could not load story specs.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Recovered specs')).toBeTruthy();
  });

  it('refreshes backlog dates when a new story appears in the snapshot', async () => {
    vi.mocked(getInProgress)
      .mockReset()
      .mockResolvedValueOnce({ items: [{ identifier: 'COM-123', title: 'First story' }] })
      .mockResolvedValueOnce({
        items: [
          { identifier: 'COM-123', title: 'First story' },
          { identifier: 'COM-124', title: 'New story' },
        ],
      });

    renderPage();
    await screen.findByText('First story');
    expect(backlogMock.refreshBacklog).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Refresh Active Work' }));
    await screen.findByText('New story');
    expect(backlogMock.refreshBacklog).toHaveBeenCalledTimes(2);
  });

  it('refreshes backlog dates when returning to the dashboard', async () => {
    vi.mocked(getInProgress).mockResolvedValue({
      items: [{ identifier: 'COM-123', title: 'First story' }],
    });

    const page = renderPage();
    await screen.findByText('First story');
    page.unmount();
    renderPage();
    await screen.findByText('First story');

    expect(backlogMock.refreshBacklog).toHaveBeenCalledTimes(2);
  });

  it('reports backlog date failures and allows retrying', async () => {
    backlogMock.error = true;
    vi.mocked(getInProgress).mockResolvedValue({
      items: [{ identifier: 'COM-123', title: 'First story' }],
    });

    renderPage();
    expect(await screen.findByText(/Backlog data may be out of date/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(backlogMock.refreshBacklog).toHaveBeenCalledTimes(2);
  });

  it('shows empty state when nothing is in progress', async () => {
    vi.mocked(getInProgress).mockResolvedValue({ items: [], computed_at: null, stale: true });

    renderPage();

    expect(await screen.findByText('Nothing in progress right now.')).toBeTruthy();
  });

  it('shows error with retry on fetch failure', async () => {
    vi.mocked(getInProgress).mockRejectedValueOnce(new Error('fetch failed'));

    renderPage();

    expect(await screen.findByText('Could not load active work.')).toBeTruthy();
  });

  it('refreshes active work from the card button without a loading flash', async () => {
    let resolveRefresh: (value: InProgressResponse) => void = () => undefined;
    const pendingRefresh = new Promise<InProgressResponse>((resolve) => {
      resolveRefresh = resolve;
    });
    const activeStory = {
      identifier: 'COM-961',
      title: 'Active story',
      state: 'In Progress',
      priority: 2,
      parent: null,
      url: null,
      agent: null,
      started_at: null,
    };
    vi.mocked(getInProgress)
      .mockReset()
      .mockResolvedValueOnce({
        items: [activeStory],
        computed_at: new Date().toISOString(),
        stale: false,
      })
      .mockReturnValueOnce(pendingRefresh);

    renderPage();
    await screen.findByText('Active story');

    const refresh = screen.getByRole('button', { name: 'Refresh Active Work' });
    fireEvent.click(refresh);
    expect((refresh as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('Active story')).toBeTruthy();
    expect(screen.queryByText('Loading')).toBeNull();

    resolveRefresh({ items: [], computed_at: new Date().toISOString(), stale: false });
    await waitFor(() => expect(screen.getByText('Nothing in progress right now.')).toBeTruthy());
    expect((refresh as HTMLButtonElement).disabled).toBe(false);
  });

  it('removes a completed story after the poll interval elapses', async () => {
    vi.useFakeTimers();
    const activeStory = {
      identifier: 'COM-961',
      title: 'Active story',
      state: 'In Progress',
      priority: 2,
      parent: null,
      url: null,
      agent: null,
      started_at: null,
    };
    const completedStory = { ...activeStory, identifier: 'COM-969', title: 'Completed story' };
    vi.mocked(getInProgress)
      .mockReset()
      .mockResolvedValueOnce({
        items: [activeStory, completedStory],
        computed_at: new Date().toISOString(),
        stale: false,
      })
      .mockResolvedValueOnce({
        items: [activeStory],
        computed_at: new Date().toISOString(),
        stale: false,
      });

    try {
      renderPage();
      await flushUpdates();
      expect(screen.getByText('Completed story')).toBeTruthy();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(60_000);
      });

      expect(screen.queryByText('Completed story')).toBeNull();
      expect(screen.getByText('Active story')).toBeTruthy();
      expect(getInProgress).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('re-fetches and removes a completed story when the tab becomes visible', async () => {
    vi.useFakeTimers();
    const activeStory = {
      identifier: 'COM-961',
      title: 'Active story',
      state: 'In Progress',
      priority: 2,
      parent: null,
      url: null,
      agent: null,
      started_at: null,
    };
    const completedStory = { ...activeStory, identifier: 'COM-969', title: 'Completed story' };
    vi.mocked(getInProgress)
      .mockReset()
      .mockResolvedValueOnce({
        items: [activeStory, completedStory],
        computed_at: new Date().toISOString(),
        stale: false,
      })
      .mockResolvedValueOnce({
        items: [activeStory],
        computed_at: new Date().toISOString(),
        stale: false,
      });

    try {
      renderPage();
      await flushUpdates();
      expect(screen.getByText('Completed story')).toBeTruthy();

      act(() => {
        setVisibility('hidden');
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(120_000);
      });
      expect(getInProgress).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Completed story')).toBeTruthy();

      act(() => {
        setVisibility('visible');
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await flushUpdates();
      expect(getInProgress).toHaveBeenCalledTimes(2);
      expect(screen.queryByText('Completed story')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('keeps the last good Active Work list on refresh failure with a non-blocking note', async () => {
    const activeStory = {
      identifier: 'COM-961',
      title: 'Active story',
      state: 'In Progress',
      priority: 2,
      parent: null,
      url: null,
      agent: null,
      started_at: null,
    };
    vi.mocked(getInProgress)
      .mockReset()
      .mockResolvedValueOnce({
        items: [activeStory],
        computed_at: new Date().toISOString(),
        stale: false,
      })
      .mockRejectedValueOnce(new Error('refresh failed'));

    renderPage();
    await screen.findByText('Active story');

    fireEvent.click(screen.getByRole('button', { name: 'Refresh Active Work' }));
    await waitFor(() => {
      expect(screen.getByText('Active story')).toBeTruthy();
      expect(screen.getByText('Could not refresh — showing last known data.')).toBeTruthy();
    });
    expect(screen.queryByText('Loading')).toBeNull();
  });

  it('shows a stale badge when the snapshot is stale', async () => {
    vi.mocked(getInProgress).mockResolvedValue({
      items: [
        {
          identifier: 'COM-123',
          title: 'Urgent story',
          state: 'In Progress',
          priority: 1,
          parent: null,
          url: null,
          agent: null,
          started_at: null,
        },
      ],
      computed_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
      stale: true,
    });

    renderPage();

    await screen.findByText(/Urgent story/);
    expect(screen.getByText('stale')).toBeTruthy();
  });
});

describe('DashboardPage view backlog link', () => {
  const renderPage = () =>
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

  it('renders a View backlog link to the product owner backlog', () => {
    renderPage();

    const link = screen.getByRole('link', { name: 'View backlog' });
    expect(link).toBeTruthy();
    expect(link.getAttribute('href')).toBe('/stories/backlog');
  });
});
