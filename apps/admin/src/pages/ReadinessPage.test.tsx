import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import ReadinessPage from './ReadinessPage';
import { getBurndown, getReadiness, transitionStory, type ReadinessStory } from '../lib/helios';

vi.mock('../lib/helios', () => ({
  getReadiness: vi.fn(),
  getBurndown: vi.fn(),
  transitionStory: vi.fn(),
}));

vi.mock('../lib/po', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/po')>()),
  storyProfile: () => null,
  DONE_STATES: new Set(['Done', 'Canceled']),
  STATE_TONE: {},
  PRIORITY_TONE: {},
  priorityLabel: () => '',
}));

vi.mock('../lib/storyFeatures', () => ({
  useStoryFeatures: () => ({
    features: {},
    loading: false,
    error: false,
    featureFor: () => null,
  }),
}));

const emptyReadiness = {
  summary: { total: 0, ready: 0, needs_work: 0 },
  stories: [],
};

const emptyBurndown = {
  empty: true,
  remaining: 0,
  total: 0,
  points: [],
  start: null,
  end: null,
  completed: 0,
};

const sprintBurndown = {
  empty: false,
  remaining: 2,
  total: 5,
  completed: 3,
  points: [
    { date: '2026-12-01', remaining: 5, ideal: 5, created: 2, finished: 1 },
    { date: '2026-12-02', remaining: 3, ideal: 3, created: 1, finished: 2 },
  ],
  start: '2026-12-01',
  end: '2026-12-02',
};

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((q) => ({
      matches: false,
      media: q,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getBurndown).mockResolvedValue(emptyBurndown);
  vi.mocked(transitionStory).mockResolvedValue({ identifier: 'US-1', state: 'Ready' });
});

function renderPage() {
  render(
    <MemoryRouter>
      <ReadinessPage />
    </MemoryRouter>
  );
}

function story(identifier: string, state: ReadinessStory['state'], ready = false): ReadinessStory {
  return {
    identifier,
    state,
    title: `Story ${identifier}`,
    priority: 3,
    missing_sections: [],
    parent: null,
    epic_linked: true,
    ready,
    url: null,
  };
}

function renderWorkflow(stories: ReadinessStory[]) {
  const ready = stories.filter((item) => item.ready).length;
  vi.mocked(getReadiness).mockResolvedValue({
    summary: { total: stories.length, ready, needs_work: stories.length - ready },
    stories,
  });
  renderPage();
}

function withinColumn(heading: HTMLElement) {
  const section = heading.closest('section');
  if (!section) throw new Error(`Missing section for ${heading.textContent}`);
  return within(section);
}

describe('ReadinessPage', () => {
  it('shows loading skeleton while the readiness fetch is pending', () => {
    vi.mocked(getReadiness).mockReturnValue(new Promise(() => {}));
    renderPage();

    expect(screen.getByText('Loading')).toBeTruthy();
  });

  it('shows the empty active-stories state', async () => {
    vi.mocked(getReadiness).mockResolvedValue(emptyReadiness);
    renderPage();

    expect(
      await screen.findByText(/No active stories in the backlog\. When the Product Owner adds/)
    ).toBeTruthy();
  });

  it('opens the story creation page from Readiness and keeps the Refresh action', () => {
    vi.mocked(getReadiness).mockResolvedValue(emptyReadiness);
    render(
      <MemoryRouter initialEntries={['/stories/readiness']}>
        <Routes>
          <Route path="/stories/readiness" element={<ReadinessPage />} />
          <Route path="/stories/create" element={<h2>Create a story</h2>} />
        </Routes>
      </MemoryRouter>
    );

    const nav = within(screen.getByRole('navigation', { name: 'Story pages' }));
    expect(nav.getByRole('link', { name: 'Readiness', current: 'page' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Refresh/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /New story/ }));
    expect(screen.getByRole('heading', { name: 'Create a story' })).toBeTruthy();
  });

  it('shows an error and retries the readiness fetch', async () => {
    vi.mocked(getReadiness).mockRejectedValueOnce(new Error('backend unavailable'));
    renderPage();

    expect(await screen.findByText('Could not reach the product-owner backend.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();

    vi.mocked(getReadiness).mockResolvedValue(emptyReadiness);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(
      await screen.findByText(/No active stories in the backlog\. When the Product Owner adds/)
    ).toBeTruthy();
  });

  it('groups stories into workflow columns with counts', async () => {
    vi.mocked(getReadiness).mockResolvedValue({
      summary: { total: 4, ready: 1, needs_work: 3 },
      stories: [
        {
          identifier: 'US-1',
          title: 'Backlog story',
          state: 'Todo',
          priority: 2,
          missing_sections: [],
          parent: null,
          epic_linked: true,
          ready: false,
          url: null,
        },
        {
          identifier: 'US-2',
          title: 'Ready story',
          state: 'Ready',
          priority: 1,
          missing_sections: [],
          parent: null,
          epic_linked: true,
          ready: true,
          url: null,
        },
        {
          identifier: 'US-3',
          title: 'In progress story',
          state: 'In Progress',
          priority: 3,
          missing_sections: [],
          parent: null,
          epic_linked: true,
          ready: false,
          url: null,
        },
        {
          identifier: 'US-4',
          title: 'Blocked story',
          state: 'Blocked',
          priority: null,
          missing_sections: [],
          parent: null,
          epic_linked: true,
          ready: false,
          url: null,
        },
      ],
    });
    renderPage();

    expect(await screen.findByRole('heading', { name: /Backlog \(1\)/ })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Ready \(1\)/ })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /In Progress \(1\)/ })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Blocked \(1\)/ })).toBeTruthy();
  });

  it('treats Backlog, Todo, and Pending stories as readiness candidates and excludes other states', async () => {
    const candidates = [
      story('US-BACKLOG', 'Backlog'),
      story('US-TODO', 'Todo'),
      story('US-PENDING', 'Pending'),
    ];
    const workflow = [
      { heading: 'Ready (1)', item: story('US-READY', 'Ready', true) },
      { heading: 'In Progress (1)', item: story('US-PROGRESS', 'In Progress') },
      { heading: 'Blocked (1)', item: story('US-BLOCKED', 'Blocked') },
    ];
    const excluded = [
      story('US-DONE', 'Done'),
      story('US-CANCELED', 'Canceled'),
      story('US-ARCHIVED', 'Archived'),
      story('US-DUPLICATE', 'Duplicate'),
      story('US-UNKNOWN', 'Mystery'),
    ];
    renderWorkflow([...candidates, ...workflow.map(({ item }) => item), ...excluded]);

    const backlog = withinColumn(await screen.findByRole('heading', { name: /Backlog \(3\)/ }));
    for (const { identifier } of candidates) {
      expect(backlog.getByText(identifier)).toBeTruthy();
    }
    for (const { heading, item } of workflow) {
      expect(backlog.queryByText(item.identifier)).toBeNull();
      const column = withinColumn(screen.getByRole('heading', { name: heading }));
      expect(column.getByText(item.identifier)).toBeTruthy();
    }
    for (const { identifier } of excluded) {
      expect(backlog.queryByText(identifier)).toBeNull();
      expect(screen.queryByText(identifier)).toBeNull();
    }
  });

  it('does not treat null, undefined, or empty state as readiness candidates (?? "" fallback)', async () => {
    const excluded = [
      story('US-NULL', null),
      story('US-UNDEF', undefined as unknown as string),
      story('US-EMPTY', ''),
    ];
    renderWorkflow([story('US-TODO', 'Todo'), ...excluded]);

    const backlog = withinColumn(await screen.findByRole('heading', { name: /Backlog \(1\)/ }));
    expect(backlog.getAllByRole('listitem')).toHaveLength(1);
    expect(backlog.getByText('US-TODO')).toBeTruthy();
    for (const { identifier } of excluded) {
      expect(screen.queryByText(identifier)).toBeNull();
    }
    for (const name of ['Ready (0)', 'In Progress (0)', 'Blocked (0)']) {
      expect(screen.getByRole('heading', { name })).toBeTruthy();
    }
  });

  it('renders explicit empty workflow columns when only excluded states are present', async () => {
    const excluded = [
      story('US-DONE', 'Done'),
      story('US-CANCELED', 'Canceled'),
      story('US-UNKNOWN', 'Mystery'),
      story('US-NULL', null),
      story('US-EMPTY', ''),
    ];
    renderWorkflow(excluded);

    expect(await screen.findByRole('heading', { name: /Backlog \(0\)/ })).toBeTruthy();
    for (const name of ['Ready (0)', 'In Progress (0)', 'In Review (0)', 'Blocked (0)']) {
      expect(screen.getByRole('heading', { name })).toBeTruthy();
    }
    expect(screen.getAllByText('Empty')).toHaveLength(5);
    for (const { identifier } of excluded) {
      expect(screen.queryByText(identifier)).toBeNull();
    }
  });

  it('renders readiness checklist labels and failed reasons', async () => {
    vi.mocked(getReadiness).mockResolvedValue({
      summary: { total: 1, ready: 1, needs_work: 0 },
      stories: [
        {
          identifier: 'US-2',
          title: 'Ready story',
          state: 'Ready',
          priority: 1,
          missing_sections: [],
          parent: null,
          epic_linked: true,
          ready: true,
          url: null,
          checklist: [
            {
              key: 'clear_ac',
              label: 'Clear acceptance criteria',
              passed: true,
              reason: 'Acceptance criteria are described.',
            },
            {
              key: 'sized',
              label: 'Sized',
              passed: false,
              reason: 'A positive priority is not assigned.',
            },
          ],
        },
      ],
    });
    renderPage();

    expect(await screen.findByText('Clear acceptance criteria')).toBeTruthy();
    expect(screen.getByText('Sized')).toBeTruthy();
    expect(screen.getByText('A positive priority is not assigned.')).toBeTruthy();
  });

  it('moves a ready story to in progress', async () => {
    vi.mocked(getReadiness).mockResolvedValue({
      summary: { total: 1, ready: 1, needs_work: 0 },
      stories: [
        {
          identifier: 'US-2',
          title: 'Ready story',
          state: 'Ready',
          priority: 1,
          missing_sections: [],
          parent: null,
          epic_linked: true,
          ready: true,
          url: null,
        },
      ],
    });
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Start working' }));

    await waitFor(() => {
      expect(transitionStory).toHaveBeenCalledWith('US-2', 'In Progress');
    });
  });

  it('unblocks a blocked story', async () => {
    vi.mocked(getReadiness).mockResolvedValue({
      summary: { total: 1, ready: 0, needs_work: 1 },
      stories: [
        {
          identifier: 'US-4',
          title: 'Blocked story',
          state: 'Blocked',
          priority: null,
          missing_sections: [],
          parent: null,
          epic_linked: true,
          ready: false,
          url: null,
        },
      ],
    });
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Unblock' }));

    await waitFor(() => {
      expect(transitionStory).toHaveBeenCalledWith('US-4', 'Ready');
    });
  });

  it('renders the burn-down chart when sprint data exists', async () => {
    vi.mocked(getReadiness).mockResolvedValue(emptyReadiness);
    vi.mocked(getBurndown).mockResolvedValue(sprintBurndown);
    renderPage();

    expect(await screen.findByRole('img', { name: 'Sprint burn-down chart' })).toBeTruthy();
    expect(screen.getAllByText('Actual').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Ideal').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Created').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Finished').length).toBeGreaterThan(0);
  });

  it('renders the ETA line in the exact format when projected ETA is present', async () => {
    vi.mocked(getReadiness).mockResolvedValue(emptyReadiness);
    vi.mocked(getBurndown).mockResolvedValue({
      ...sprintBurndown,
      projected_days_to_finish: 4,
      projected_finish_date: '2026-12-22',
      rate_basis: 'last_7_days',
    });
    renderPage();

    const eta = await screen.findByText(
      '~4 days to clear backlog, est. 2026-12-22, based on last 7 days'
    );
    expect(eta.classList.contains('break-words')).toBe(true);
    expect(eta.classList.contains('w-full')).toBe(true);
    expect(eta.className).not.toMatch(/w-\[[\d.]+px\]/);
    const chart = screen.getByRole('img', { name: 'Sprint burn-down chart' });
    expect(chart.querySelectorAll('polyline, path, line')).toHaveLength(4);
  });

  it('renders an EmptyNote empty-state when ETA is null', async () => {
    vi.mocked(getReadiness).mockResolvedValue(emptyReadiness);
    vi.mocked(getBurndown).mockResolvedValue({
      ...sprintBurndown,
      projected_days_to_finish: null,
      projected_finish_date: null,
      rate_basis: 'last_7_days',
    });
    renderPage();

    expect(
      await screen.findByText('No ETA yet — not enough completed stories to project a finish date.')
    ).toBeTruthy();
    expect(screen.queryByText(/~\d+ days to clear backlog/)).toBeNull();
  });

  it.each([
    ['full_window', 'full window'],
    [undefined, 'last 7 days'],
  ])('renders the ETA basis for rate_basis %s', async (rateBasis, basis) => {
    vi.mocked(getReadiness).mockResolvedValue(emptyReadiness);
    vi.mocked(getBurndown).mockResolvedValue({
      ...sprintBurndown,
      projected_days_to_finish: 4,
      projected_finish_date: '2026-12-22',
      rate_basis: rateBasis,
    });
    renderPage();

    expect(
      await screen.findByText(`~4 days to clear backlog, est. 2026-12-22, based on ${basis}`)
    ).toBeTruthy();
  });

  it('submits an in-progress story for review', async () => {
    vi.mocked(transitionStory).mockResolvedValueOnce({ identifier: 'US-9', state: 'In Review' });
    renderWorkflow([story('US-9', 'In Progress')]);

    fireEvent.click(await screen.findByRole('button', { name: 'Submit for review' }));

    await waitFor(() => {
      expect(transitionStory).toHaveBeenCalledWith('US-9', 'In Review');
    });
  });

  it('renders stories in the In Review column without move actions', async () => {
    renderWorkflow([story('US-9', 'In Review')]);

    const column = withinColumn(await screen.findByRole('heading', { name: 'In Review (1)' }));
    expect(column.getByText('US-9')).toBeTruthy();
    expect(column.queryAllByRole('button')).toHaveLength(0);
  });

  it('blocks a ready story', async () => {
    vi.mocked(getReadiness).mockResolvedValue({
      summary: { total: 1, ready: 1, needs_work: 0 },
      stories: [
        {
          identifier: 'US-7',
          title: 'Ready story',
          state: 'Ready',
          priority: 2,
          missing_sections: [],
          parent: null,
          epic_linked: true,
          ready: true,
          url: null,
        },
      ],
    });
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Block' }));

    await waitFor(() => {
      expect(transitionStory).toHaveBeenCalledWith('US-7', 'Blocked');
    });
  });

  it('marks a backlog story ready', async () => {
    vi.mocked(getReadiness).mockResolvedValue({
      summary: { total: 1, ready: 0, needs_work: 1 },
      stories: [
        {
          identifier: 'US-6',
          title: 'Backlog story',
          state: 'Todo',
          priority: 2,
          missing_sections: [],
          parent: null,
          epic_linked: true,
          ready: false,
          url: null,
        },
      ],
    });
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Mark ready' }));

    await waitFor(() => {
      expect(transitionStory).toHaveBeenCalledWith('US-6', 'Ready');
    });
  });

  it('shows an error when a transition fails', async () => {
    vi.mocked(getReadiness).mockResolvedValue({
      summary: { total: 1, ready: 1, needs_work: 0 },
      stories: [
        {
          identifier: 'US-7',
          title: 'Ready story',
          state: 'Ready',
          priority: 2,
          missing_sections: [],
          parent: null,
          epic_linked: true,
          ready: true,
          url: null,
        },
      ],
    });
    vi.mocked(transitionStory).mockRejectedValueOnce(new Error('boom'));
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Start working' }));

    expect(await screen.findByText('boom')).toBeTruthy();
  });

  it('shows unmet readiness requirements when marking a backlog story ready fails', async () => {
    const message =
      'story is not ready; unmet requirements: Sized — A positive priority is not assigned.';
    vi.mocked(getReadiness).mockResolvedValue({
      summary: { ...emptyReadiness.summary, total: 1, needs_work: 1 },
      stories: [{ ...story('US-6', 'Backlog'), priority: null }],
    });
    vi.mocked(transitionStory).mockRejectedValueOnce(new Error(message));
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Mark ready' }));

    expect(await screen.findByText(message)).toBeTruthy();
  });

  it('sorts stories by priority then identifier within a column', async () => {
    vi.mocked(getReadiness).mockResolvedValue({
      summary: { total: 2, ready: 0, needs_work: 2 },
      stories: [
        {
          identifier: 'US-9',
          title: 'Later backlog story',
          state: 'Todo',
          priority: 2,
          missing_sections: [],
          parent: null,
          epic_linked: true,
          ready: false,
          url: null,
        },
        {
          identifier: 'US-8',
          title: 'Earlier backlog story',
          state: 'Todo',
          priority: 2,
          missing_sections: [],
          parent: null,
          epic_linked: true,
          ready: false,
          url: null,
        },
      ],
    });
    renderPage();

    expect(await screen.findByRole('heading', { name: /Backlog \(2\)/ })).toBeTruthy();
  });
});

describe('ReadinessPage responsive classes', () => {
  const readyStory = {
    identifier: 'US-2',
    title: 'Ready story',
    state: 'Ready',
    priority: 1,
    missing_sections: [],
    parent: null,
    epic_linked: true,
    ready: true,
    url: null,
  };

  it('uses responsive summary cards and workflow columns', async () => {
    vi.mocked(getReadiness).mockResolvedValue({
      summary: { total: 1, ready: 1, needs_work: 0 },
      stories: [readyStory],
    });

    const { container } = render(
      <MemoryRouter>
        <ReadinessPage />
      </MemoryRouter>
    );

    await screen.findByRole('button', { name: 'Start working' });

    const summaryCards = container.querySelector('[class*="sm:grid-cols-3"]');
    expect(summaryCards).toBeTruthy();
    expect(summaryCards?.getAttribute('class')).toContain('grid-cols-1');

    const columns = container.querySelector('[class*="lg:grid-cols-2"]');
    expect(columns).toBeTruthy();
    expect(columns?.getAttribute('class')).toContain('xl:grid-cols-4');
  });

  it('gives move controls touch-friendly dimensions', async () => {
    vi.mocked(getReadiness).mockResolvedValue({
      summary: { total: 1, ready: 1, needs_work: 0 },
      stories: [readyStory],
    });

    render(
      <MemoryRouter>
        <ReadinessPage />
      </MemoryRouter>
    );

    const moveControl = await screen.findByRole('button', { name: 'Start working' });
    expect(moveControl.className).toContain('min-h-11');
    expect(moveControl.className).toContain('min-w-11');
  });

  it('keeps the root wrapper full-width', async () => {
    vi.mocked(getReadiness).mockResolvedValue({
      summary: { total: 1, ready: 1, needs_work: 0 },
      stories: [readyStory],
    });

    const { container } = render(
      <MemoryRouter>
        <ReadinessPage />
      </MemoryRouter>
    );

    await screen.findByRole('button', { name: 'Start working' });

    expect(container.querySelector('[class*="max-w-full"]')).toBeTruthy();
  });
});
