import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ACTIVE_PROFILE_STORAGE_KEY } from '../lib/activeProfile';
import { getGroomingStatus } from '../lib/helios';
import type { BacklogItem, GroomingStatusSummary } from '../lib/helios';
import { StoriesGroomingPage } from './StoriesGroomingPage';

const state = {
  backlog: [] as BacklogItem[],
  loadingBacklog: false,
  backlogLoadError: false,
  error: false,
  refreshBacklog: vi.fn(),
};

vi.mock('../context/ProductOwnerDataContext', () => ({ useProductOwnerData: () => state }));

vi.mock('../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/api')>();
  return { ...actual, fetchSplitPreview: vi.fn().mockResolvedValue([]) };
});

const actualHelios = vi.hoisted(() => ({
  getGroomingStatus: null as (() => Promise<GroomingStatusSummary | null>) | null,
}));

vi.mock('../lib/helios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/helios')>();
  actualHelios.getGroomingStatus = actual.getGroomingStatus;
  return { ...actual, getGroomingStatus: vi.fn().mockResolvedValue(null) };
});

afterEach(() => {
  cleanup();
  localStorage.removeItem(ACTIVE_PROFILE_STORAGE_KEY);
});
beforeEach(() => {
  state.backlog = [];
  state.loadingBacklog = false;
  state.backlogLoadError = false;
  state.error = false;
  state.refreshBacklog.mockReset();
  vi.mocked(getGroomingStatus).mockReset();
  vi.mocked(getGroomingStatus).mockResolvedValue(null);
});

function story(
  identifier: string,
  state: BacklogItem['state'],
  title = `Story ${identifier}`,
  overrides: Partial<BacklogItem> = {}
): BacklogItem {
  return {
    identifier,
    title,
    state,
    priority: null,
    assignee: null,
    parent: null,
    url: null,
    description: null,
    labels: [],
    ...overrides,
  };
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/stories/grooming']}>
      <StoriesGroomingPage />
    </MemoryRouter>
  );
}

it('lists only stories in Grooming and announces the count once', () => {
  state.backlog = [
    story('COM-G1', 'Grooming'),
    story('COM-T1', 'Todo'),
    story('COM-P1', 'In Progress'),
    story('COM-N1', null),
    story('COM-G2', 'Grooming'),
  ];
  renderPage();

  expect(screen.getByText('Story COM-G1')).toBeTruthy();
  expect(screen.getByText('Story COM-G2')).toBeTruthy();
  expect(screen.queryByText('Story COM-T1')).toBeNull();
  expect(screen.queryByText('Story COM-P1')).toBeNull();
  expect(screen.queryByText('Story COM-N1')).toBeNull();
  const count = screen.getByText('2 stories in Grooming');
  expect(count.tagName).toBe('P');
  expect(count.getAttribute('aria-live')).toBe('polite');
});

it('uses a singular count for one story', () => {
  state.backlog = [story('COM-G1', 'Grooming')];
  renderPage();

  expect(screen.getByText('1 story in Grooming')).toBeTruthy();
});

it('shows every Grooming story regardless of profile and requests an unscoped status', async () => {
  state.backlog = [
    story('COM-G1', 'Grooming', 'Admin profile story', { labels: ['profile:admin'] }),
    story('COM-G2', 'Grooming', 'Other profile story', { labels: ['profile:vimalmenon'] }),
  ];
  vi.mocked(getGroomingStatus).mockResolvedValue({ promoted: 0, flagged: 0, split: 0 });
  renderPage();

  await screen.findByText('Latest grooming pass');
  expect(screen.getByText('Admin profile story')).toBeTruthy();
  expect(screen.getByText('Other profile story')).toBeTruthy();
  expect(screen.queryByText(/Showing /)).toBeNull();
  expect(document.querySelector('[data-profile-scope]')).toBeNull();
  expect(getGroomingStatus).toHaveBeenCalledWith();
});

it('shows a zero count and empty note when no stories are in Grooming', () => {
  state.backlog = [story('COM-T1', 'Todo')];
  renderPage();

  expect(screen.getByText('0 stories in Grooming')).toBeTruthy();
  expect(
    screen.getByText('No stories awaiting grooming right now.', { selector: '[role="status"]' })
  ).toBeTruthy();
  expect(screen.queryAllByRole('listitem')).toHaveLength(0);
});

it('uses a mobile-first grid without fixed widths or truncation', () => {
  state.backlog = [story('COM-G1', 'Grooming')];
  const { container } = renderPage();

  expect(screen.getByRole('list').className).toBe(
    'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3'
  );
  const classes = Array.from(container.querySelectorAll('*')).flatMap((element) =>
    Array.from(element.classList)
  );
  expect(classes.filter((className) => /(?:^|[^-])(?:w|min-w)-\[\d/.test(className))).toEqual([]);
  expect(classes).not.toContain('grid-cols-2');
  expect(classes).not.toContain('grid-cols-3');
  expect(classes).not.toContain('truncate');
  expect(classes).not.toContain('whitespace-nowrap');
});

it('renders a linked StoryRow with a wrapping title, one text badge, and grooming timestamps', () => {
  const title = 'GroomingStoryWithALongUnbrokenTitle';
  state.backlog = [
    story('COM-G1', 'Grooming', title, {
      grooming_started_at: '2026-12-17T00:00:00Z',
      grooming_completed_at: '2026-12-18T00:00:00Z',
    }),
  ];
  renderPage();

  const item = screen.getByRole('listitem');
  const row = within(item);
  const link = row.getByRole('link', { name: /COM-G1.*GroomingStoryWithALongUnbrokenTitle/ });
  expect(link.getAttribute('href')).toBe('/stories/COM-G1');
  expect(within(link).getByText('COM-G1')).toBeTruthy();
  expect(within(link).getByText(title, { selector: 'span' }).classList).toContain('break-words');
  const badge = row.getByText('Grooming', { exact: true });
  expect(badge.classList).toContain('rounded-full');
  expect(badge.classList).toContain('shrink-0');
  expect(badge.parentElement?.classList).toContain('shrink-0');
  expect(row.getByText(/Grooming started/)).toBeTruthy();
  expect(row.getByText(/Grooming completed/)).toBeTruthy();
  expect(
    Array.from(
      item.querySelectorAll(
        'a, button, input, select, textarea, summary, [tabindex], [contenteditable], [role="button"], [role="link"]'
      )
    )
  ).toEqual([link]);
});

it('renders all five story timestamps as local date and time strings', async () => {
  const timestamps = {
    created_at: '2026-12-16T10:00:00Z',
    started_at: '2026-12-17T11:00:00Z',
    completed_at: '2026-12-18T12:00:00Z',
    grooming_started_at: '2026-12-17T00:00:00Z',
    grooming_completed_at: '2026-12-18T00:00:00Z',
  };
  state.backlog = [story('COM-G1', 'Grooming', undefined, timestamps)];

  renderPage();
  await screen.findByRole('alert');

  const item = screen.getByRole('listitem');
  const row = within(item);
  for (const [label, value] of [
    ['Created', timestamps.created_at],
    ['Started', timestamps.started_at],
    ['Completed', timestamps.completed_at],
    ['Grooming started', timestamps.grooming_started_at],
    ['Grooming completed', timestamps.grooming_completed_at],
  ]) {
    expect(row.getByText(label).textContent).toBe(`${label} ${new Date(value).toLocaleString()}`);
  }
  expect(item.textContent).not.toContain('Invalid Date');
});

it('shows a loading skeleton while the backlog is empty', () => {
  state.loadingBacklog = true;
  renderPage();

  expect(screen.getByRole('status', { name: 'Loading' })).toBeTruthy();
  expect(screen.getByText('0 stories in Grooming')).toBeTruthy();
  expect(screen.queryByText('No stories awaiting grooming right now.')).toBeNull();
});

it('shows the backlog error ahead of loading and retries on request', () => {
  state.backlogLoadError = true;
  state.loadingBacklog = true;
  renderPage();

  const alert = within(screen.getByRole('alert'));
  expect(alert.getByText('Could not load the backlog.')).toBeTruthy();
  expect(screen.queryByRole('status', { name: 'Loading' })).toBeNull();
  expect(screen.getByText('0 stories in Grooming')).toBeTruthy();
  fireEvent.click(alert.getByRole('button', { name: 'Retry' }));
  expect(state.refreshBacklog).toHaveBeenCalledOnce();
});

describe('StoriesGroomingPage grooming pass summary', () => {
  it('renders promoted, flagged, and split counts from the status endpoint', async () => {
    vi.mocked(getGroomingStatus).mockResolvedValue({ promoted: 4, flagged: 2, split: 1 });
    state.backlog = [story('COM-G1', 'Grooming')];

    renderPage();

    const region = await screen.findByRole('region', {
      name: 'Latest grooming pass summary',
    });
    expect(within(region).getByRole('heading', { name: 'Latest grooming pass' })).toBeTruthy();
    expect(within(region).getByText('Promoted')).toBeTruthy();
    expect(within(region).getByText('Flagged')).toBeTruthy();
    expect(within(region).getByText('Split')).toBeTruthy();
    expect(within(region).getByText('4')).toBeTruthy();
    expect(within(region).getByText('2')).toBeTruthy();
    expect(within(region).getByText('1')).toBeTruthy();
    expect(screen.getByText('1 story in Grooming')).toBeTruthy();
    expect(screen.getByText('Story COM-G1')).toBeTruthy();
    expect(screen.queryByText(/Grooming pass summary unavailable/)).toBeNull();
  });

  it('shows a loading skeleton while the status summary loads', () => {
    vi.mocked(getGroomingStatus).mockReturnValue(new Promise(() => {}));
    state.backlog = [story('COM-G1', 'Grooming')];

    renderPage();

    expect(screen.getByLabelText('Loading latest grooming pass summary')).toBeTruthy();
    expect(screen.getByText('1 story in Grooming')).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Latest grooming pass summary' })).toBeNull();
  });

  it.each([
    ['an Error', new Error('status 502')],
    ['a non-Error value', 'bad'],
  ])('degrades gracefully when the status endpoint rejects with %s', async (_label, rejection) => {
    vi.mocked(getGroomingStatus).mockRejectedValue(rejection);
    state.backlog = [story('COM-G1', 'Grooming')];

    renderPage();

    await waitFor(() =>
      expect(
        screen.getByText('Grooming pass summary unavailable (status endpoint error).')
      ).toBeTruthy()
    );
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText(/Follow-up:/, { selector: '[role="status"]' })).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Latest grooming pass summary' })).toBeNull();
    expect(screen.getByText('Story COM-G1')).toBeTruthy();
    expect(screen.getByText('1 story in Grooming')).toBeTruthy();
  });

  it('degrades gracefully when no pass summary is reported yet', async () => {
    vi.mocked(getGroomingStatus).mockResolvedValue(null);
    state.backlog = [story('COM-G1', 'Grooming')];

    renderPage();

    await waitFor(() =>
      expect(
        screen.getByText('Grooming pass summary unavailable (no pass reported yet).')
      ).toBeTruthy()
    );
    expect(screen.getByRole('alert')).toBeTruthy();
    const followUp = screen.getByText(/Follow-up:/, { selector: '[role="status"]' });
    expect(within(followUp).getByText(/Follow-up:/)).toBeTruthy();
    expect(followUp.className).toContain('border-dashed');
    expect(screen.queryByRole('region', { name: 'Latest grooming pass summary' })).toBeNull();
    expect(screen.getByText('Story COM-G1')).toBeTruthy();
  });

  it.each([
    ['missing counts', {}],
    ['non-numeric counts', { promoted: 'oops', flagged: null, split: {} }],
    ['a non-finite count', { promoted: Number.NaN, flagged: 1, split: 2 }],
  ])('degrades gracefully when the pass summary has %s', async (_label, summary) => {
    vi.mocked(getGroomingStatus).mockResolvedValue(summary as unknown as GroomingStatusSummary);
    state.backlog = [story('COM-G1', 'Grooming')];

    renderPage();

    const alert = await screen.findByRole('alert');
    expect(
      within(alert).getByText('Grooming pass summary unavailable (no pass reported yet).')
    ).toBeTruthy();
    expect(screen.getByText(/Follow-up:/)).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Latest grooming pass summary' })).toBeNull();
    expect(within(screen.getByRole('listitem')).getByText('Story COM-G1')).toBeTruthy();
    expect(screen.getByText('1 story in Grooming')).toBeTruthy();
  });

  it('lays out promoted, flagged, and split counts in a mobile-first grid with no fixed widths', async () => {
    vi.mocked(getGroomingStatus).mockResolvedValue({ promoted: 3, flagged: 2, split: 1 });
    state.backlog = [story('COM-G1', 'Grooming')];

    renderPage();

    const region = await screen.findByRole('region', {
      name: 'Latest grooming pass summary',
    });
    expect(within(region).getByText('Promoted')).toBeTruthy();
    expect(within(region).getByText('3')).toBeTruthy();
    expect(within(region).getByText('Flagged')).toBeTruthy();
    expect(within(region).getByText('2')).toBeTruthy();
    expect(within(region).getByText('Split')).toBeTruthy();
    expect(within(region).getByText('1')).toBeTruthy();

    const grid = region.querySelector('dl');
    expect(grid?.className).toBe('grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3');
    const tokens = (grid?.className ?? '').split(/\s+/);
    expect(tokens).not.toContain('grid-cols-3');
    expect(tokens).toContain('grid-cols-1');
    expect(tokens).toContain('sm:grid-cols-2');
    expect(tokens).toContain('lg:grid-cols-3');
    expect(
      Array.from(region.querySelectorAll('*')).flatMap((element) => Array.from(element.classList))
    ).not.toEqual(expect.arrayContaining([expect.stringMatching(/(?:^|[^-])(?:w|min-w)-\[\d/)]));
  });

  it('renders page content without blanking when the status endpoint returns an empty items array', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ items: [] }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    vi.mocked(getGroomingStatus).mockImplementation(
      actualHelios.getGroomingStatus as () => Promise<GroomingStatusSummary | null>
    );
    state.backlog = [story('COM-G1', 'Grooming')];

    try {
      renderPage();

      await waitFor(() =>
        expect(
          screen.getByText('Grooming pass summary unavailable (no pass reported yet).')
        ).toBeTruthy()
      );
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/po/grooming/status'),
        expect.any(Object)
      );
      expect(screen.queryByRole('region', { name: 'Latest grooming pass summary' })).toBeNull();
      expect(screen.getByText('1 story in Grooming')).toBeTruthy();
      expect(screen.getByText('Story COM-G1')).toBeTruthy();
      expect(screen.getByRole('heading', { name: 'Grooming' })).toBeTruthy();
    } finally {
      vi.unstubAllGlobals();
      vi.mocked(getGroomingStatus).mockReset();
    }
  });
});

describe('StoriesGroomingPage API client harness', () => {
  it('mocks the stories API client, unwraps ListResponse.items, uses fixed dates and role/label queries', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-20T12:00:00Z'));
    try {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            items: [{ promoted: 5, flagged: 1, split: 2 }],
          }),
          { status: 200 }
        )
      );
      vi.stubGlobal('fetch', fetchMock);
      vi.mocked(getGroomingStatus).mockImplementation(
        actualHelios.getGroomingStatus as () => Promise<GroomingStatusSummary | null>
      );
      state.backlog = [
        story('COM-G9', 'Grooming', 'Fixed date grooming story', {
          grooming_started_at: '2026-12-17T00:00:00Z',
        }),
      ];

      renderPage();

      const region = await screen.findByRole('region', {
        name: 'Latest grooming pass summary',
      });
      expect(within(region).getByText('Promoted')).toBeTruthy();
      expect(within(region).getByText('5')).toBeTruthy();
      expect(within(region).getByText('Flagged')).toBeTruthy();
      expect(within(region).getByText('1')).toBeTruthy();
      expect(within(region).getByText('Split')).toBeTruthy();
      expect(within(region).getByText('2')).toBeTruthy();
      expect(screen.getByRole('link', { name: /COM-G9.*Fixed date grooming story/ })).toBeTruthy();
      expect(screen.getByText(/Grooming started/)).toBeTruthy();
      expect(screen.getByText('1 story in Grooming')).toBeTruthy();
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/po/grooming/status'),
        expect.any(Object)
      );
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
      vi.mocked(getGroomingStatus).mockReset();
    }
  });
});
