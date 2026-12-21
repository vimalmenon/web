import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { BacklogView, useProductOwnerData } from '../context/ProductOwnerDataContext';
import { getBurndown, transitionStory, type BacklogItem, type Burndown } from '../lib/helios';
import { expectTouchTarget } from '../test/responsiveA11y';
import BacklogPage from './BacklogPage';

const ctx = vi.hoisted(() => ({ current: null as ReturnType<typeof useProductOwnerData> | null }));

vi.mock('../context/ProductOwnerDataContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../context/ProductOwnerDataContext')>()),
  useProductOwnerData: () => ctx.current,
}));

vi.mock('../lib/helios', () => ({
  checkDuplicateStories: vi.fn(),
  createStoryIntake: vi.fn(),
  deleteStory: vi.fn(),
  getBurndown: vi.fn(),
  getAllStorySpecs: vi.fn().mockResolvedValue([]),
  getMainStories: vi.fn().mockResolvedValue([]),
  getStorySpecs: vi.fn(),
  pickMainStory: vi.fn(),
  pickStory: vi.fn(),
  qaReview: vi.fn(),
  reorderStory: vi.fn(),
  setStorySpecs: vi.fn(),
  suggestNext: vi.fn().mockResolvedValue({ recommendation: '', backlog: [], focus_mapped: true }),
  transitionStory: vi.fn().mockResolvedValue({ identifier: 'R', state: 'Blocked' }),
  updatePriority: vi.fn(),
}));

vi.mock('../lib/storyFeatures', () => ({
  useStoryFeatures: () => ({ features: {}, loading: false, error: false, featureFor: () => null }),
}));

const sprintBurndown: Burndown = {
  empty: false,
  remaining: 2,
  total: 5,
  completed: 3,
  points: [
    { date: '2026-12-01', remaining: 5, ideal: 5, created: 2, finished: 1 },
    { date: '2026-12-02', remaining: 2, ideal: 2, created: 0, finished: 3 },
  ],
  start: '2026-12-01',
  end: '2026-12-02',
};

function story(
  identifier: string,
  title: string,
  overrides: Partial<BacklogItem> = {}
): BacklogItem {
  return {
    identifier,
    title,
    state: 'Todo',
    priority: 3,
    assignee: null,
    parent: null,
    url: null,
    labels: [],
    ...overrides,
  };
}

const linearUrl = 'https://linear.app/team/issue/O';
const readyStory = story('R', 'Ready story', { state: 'Ready', parent: 'E' });
const backlog = [
  story('E', 'Epic without criteria', { state: 'In Progress' }),
  story('O', 'Unparented story', { url: linearUrl }),
  story('E2', 'Epic without active children'),
  readyStory,
  story('B', 'Blocked story', { state: 'Blocked', parent: 'E' }),
  story('D', 'Finished story', { state: 'Done', parent: 'E2' }),
];

function renderPage(
  initialPath = '/stories/backlog',
  initialView: BacklogView = 'readiness',
  items = backlog
) {
  const baseContext = {
    backlog: items,
    setBacklog: vi.fn(),
    dependencyMaps: { blockedBy: new Map(), blocks: new Map() },
    dates: new Map(),
    loadingBacklog: false,
    backlogLoadError: false,
    error: false,
    setError: vi.fn(),
    expandedId: null,
    setExpandedId: vi.fn(),
    backlogFilter: 'active',
    setBacklogFilter: vi.fn(),
    priorityFilter: 'all',
    setPriorityFilter: vi.fn(),
    profileFilter: 'all',
    setProfileFilter: vi.fn(),
    page: 0,
    setPage: vi.fn(),
    refreshBacklog: vi.fn().mockResolvedValue(undefined),
    loadDependencies: vi.fn().mockResolvedValue(undefined),
  } as const;

  function StatefulBacklogPage() {
    const [view, setView] = useState(initialView);
    ctx.current = { ...baseContext, view, setView };
    return <BacklogPage />;
  }

  render(
    <MemoryRouter initialEntries={[initialPath]}>
      <StatefulBacklogPage />
    </MemoryRouter>
  );
}

function expectCount(region: HTMLElement, label: string, count: number) {
  const summary = within(region).getByText(label, { exact: true }).parentElement!;
  expect(within(summary).getByText(String(count), { exact: true })).toBeTruthy();
}

function column(heading: string) {
  return within(screen.getByRole('heading', { name: heading }).closest('section')!);
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getBurndown).mockResolvedValue(sprintBurndown);
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((media: string) => ({
      matches: false,
      media,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('renders Ready vs blocked lens and burndown from the same backlog payload', async () => {
  renderPage();
  fireEvent.change(screen.getByRole('textbox', { name: 'Search tickets' }), {
    target: { value: 'no matching ticket' },
  });
  await screen.findByRole('heading', { name: 'Ready vs blocked' });

  const summary = screen.getByRole('region', { name: 'Ready vs blocked' });
  expectCount(summary, 'Total', 5);
  expectCount(summary, 'Ready', 1);
  expectCount(summary, 'Blocked', 1);
  expectCount(summary, 'Needs work', 4);
  expect(column('Backlog (2)').getByText('Unparented story')).toBeTruthy();
  expect(column('Ready (1)').getByText('Ready story')).toBeTruthy();
  expect(
    within(column('Ready (1)').getByRole('article')).getByText('Ready', { exact: true })
  ).toBeTruthy();
  expect(column('In Progress (1)').getByText('Epic without criteria')).toBeTruthy();
  expect(column('In Review (0)').getByText('Empty')).toBeTruthy();
  expect(column('Blocked (1)').getByText('Blocked story')).toBeTruthy();
  expect(
    within(column('Blocked (1)').getByRole('article')).getByText('Blocked', { exact: true })
  ).toBeTruthy();
  expect(screen.queryByText('Finished story')).toBeNull();
  expect(await screen.findByRole('img', { name: 'Sprint burn-down chart' })).toBeTruthy();
  expect(getBurndown).toHaveBeenCalledWith();
});

it('renders Coverage gaps section derived from the same backlog payload', async () => {
  renderPage();
  const coverage = screen.getByRole('region', { name: 'Coverage gaps' });
  expect(coverage.id).toBe('coverage-gaps');
  expectCount(coverage, 'No epic', 1);
  expectCount(coverage, 'Empty epics', 1);
  expectCount(coverage, 'Missing AC', 1);

  const orphans = column('Stories with no epic 1');
  expect(orphans.getByText('Unparented story')).toBeTruthy();
  expect(orphans.getByText('no epic')).toBeTruthy();
  expect(orphans.getByRole('link', { name: 'Open in Linear' }).getAttribute('href')).toBe(
    linearUrl
  );
  const emptyEpics = column('Epics with no stories 1');
  expect(emptyEpics.getByText('Epic without active children')).toBeTruthy();
  expect(emptyEpics.getByText('no active stories')).toBeTruthy();
  const missingAc = column('Epics missing acceptance criteria 1');
  expect(missingAc.getByText('Epic without criteria')).toBeTruthy();
  expect(missingAc.getByText('missing acceptance criteria')).toBeTruthy();
  await screen.findByRole('img', { name: 'Sprint burn-down chart' });
});

it('shows the coverage empty state for healthy backlog items', async () => {
  renderPage(undefined, 'readiness', [
    story('E', 'Healthy epic', { description: 'Acceptance criteria' }),
    readyStory,
  ]);
  expect(
    await screen.findByText(
      'No coverage gaps — every story has an epic, every epic has stories, and every epic has acceptance criteria.'
    )
  ).toBeTruthy();
  await screen.findByRole('img', { name: 'Sprint burn-down chart' });
});

it('selects Readiness from the query and scrolls to coverage for #coverage', async () => {
  const scrollIntoView = vi.fn();
  const original = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollIntoView');
  Object.defineProperty(Element.prototype, 'scrollIntoView', {
    configurable: true,
    value: scrollIntoView,
  });
  try {
    renderPage('/stories/backlog?view=readiness#coverage', 'list');
    await screen.findByTestId('backlog-readiness-view');
    expect(screen.getByRole('tab', { name: 'Readiness', selected: true })).toBeTruthy();
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start' });
    expect(scrollIntoView.mock.contexts).toContain(
      screen.getByRole('region', { name: 'Coverage gaps' })
    );
    await screen.findByRole('img', { name: 'Sprint burn-down chart' });
  } finally {
    if (original) Object.defineProperty(Element.prototype, 'scrollIntoView', original);
    else Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
  }
});

it('opens Readiness by tab click and disables transition buttons while moving', async () => {
  renderPage(undefined, 'list', [readyStory]);
  const tab = screen.getByRole('tab', { name: 'Readiness', selected: false });
  expectTouchTarget(tab);
  fireEvent.click(tab);
  expect(screen.getByRole('tab', { name: 'Readiness', selected: true })).toBe(tab);
  await screen.findByRole('img', { name: 'Sprint burn-down chart' });
  const block = column('Ready (1)').getByRole<HTMLButtonElement>('button', { name: 'Block' });
  expectTouchTarget(block);
  expect(block.classList.contains('min-w-11')).toBe(true);
  let finishTransition!: () => void;
  vi.mocked(transitionStory).mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finishTransition = () => resolve({ identifier: 'R', state: 'Blocked' });
      })
  );
  fireEvent.click(block);
  expect(block.disabled).toBe(true);
  expect(transitionStory).toHaveBeenCalledWith('R', 'Blocked');
  finishTransition();
  await waitFor(() => expect(block.disabled).toBe(false));
});

it('retries a failed burn-down request for the selected window', async () => {
  renderPage();
  await screen.findByRole('img', { name: 'Sprint burn-down chart' });
  vi.mocked(getBurndown).mockRejectedValueOnce(new Error('Invalid start date'));

  fireEvent.click(screen.getByRole('button', { name: '7 days' }));
  expect(await screen.findByText('Invalid start date')).toBeTruthy();
  const selectedWindow = vi.mocked(getBurndown).mock.lastCall?.[0];
  expect(selectedWindow?.start).toMatch(/^\d{4}-\d{2}-\d{2}$/);

  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(getBurndown).toHaveBeenLastCalledWith(selectedWindow);
  expect(await screen.findByRole('img', { name: 'Sprint burn-down chart' })).toBeTruthy();
});
