import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { afterEach, assert, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import BacklogPage, {
  buildEpicRollup,
  moveItemBefore,
  orderByPickup,
  resolveAcceptanceCriteria,
} from './BacklogPage';
import { ProductOwnerDataProvider, useProductOwnerData } from '../context/ProductOwnerDataContext';
import type { BacklogFilter, BacklogView } from '../context/ProductOwnerDataContext';
import { chooseSelectOption } from '../test/select';
import type { BacklogItem, MainStoryGroup, NextSuggestion, StorySpecs } from '../lib/helios';
import {
  bulkAssignEpic,
  bulkUpdatePriority,
  checkDuplicateStories,
  createStoryIntake,
  deleteStory,
  getBacklog,
  getMainStories,
  getStorySpecs,
  pickMainStory,
  pickStory,
  qaReview,
  reorderStory,
  setStorySpecs,
  suggestNext,
  transitionStory,
} from '../lib/helios';
import StoryQaReviewQueuePage from './StoryQaReviewQueuePage';
import { unwrapListResponse } from '../lib/api';
import { matchesProfileFilter } from '../lib/po';

const ctx = vi.hoisted(() => ({ current: null as unknown }));
const sharedProfile = vi.hoisted(() => ({
  current: null as null | { activeProfile: string; setActiveProfile: (value: string) => void },
}));
vi.mock('../lib/activeProfile', () => ({
  useOptionalActiveProfile: () => sharedProfile.current,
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

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

vi.mock('../context/ProductOwnerDataContext', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../context/ProductOwnerDataContext')>();
  return {
    ProductOwnerDataProvider: actual.ProductOwnerDataProvider,
    useProductOwnerData: () => ctx.current ?? actual.useProductOwnerData(),
    matchesBacklogFilter: (item: Pick<BacklogItem, 'state'>, filter: BacklogFilter) => {
      const done = new Set(['Done', 'Canceled', 'Archived', 'Duplicate']).has(item.state ?? '');
      if (filter === 'active') return !done;
      if (filter === 'todo') return item.state === 'Todo';
      if (filter === 'ready') return item.state === 'Ready';
      if (filter === 'grooming') return item.state === 'Grooming';
      if (filter === 'inprogress') return item.state === 'In Progress';
      if (filter === 'inreview') return item.state === 'In Review';
      if (filter === 'blocked') return item.state === 'Blocked';
      if (filter === 'done') return done;
      return true;
    },
  };
});

vi.mock('../lib/helios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/helios')>();
  const transitionStory = vi.fn<typeof actual.transitionStory>();
  const pickUpStory: typeof actual.pickUpStory = (identifier, options) =>
    actual.pickUpStory(identifier, { ...options, transition: transitionStory });
  return {
    bulkAssignEpic: vi.fn(),
    bulkUpdatePriority: vi.fn(),
    checkDuplicateStories: vi.fn(),
    createStoryIntake: vi.fn(),
    deleteStory: vi.fn(),
    getAllStorySpecs: vi.fn().mockResolvedValue([]),
    getBacklog: vi.fn(),
    getBurndown: vi.fn().mockResolvedValue({
      empty: true,
      remaining: 0,
      total: 0,
      points: [],
      start: null,
      end: null,
      completed: 0,
    }),
    getMainStories: vi.fn(),
    getStorySpecs: vi.fn(),
    pickMainStory: vi.fn(),
    pickStory: vi.fn(),
    pickUpStory,
    qaReview: vi.fn(),
    reorderStory: vi.fn(),
    setStorySpecs: vi.fn(),
    suggestNext: vi.fn(),
    transitionStory,
    updatePriority: vi.fn(),
  };
});

vi.mock('../lib/po', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/po')>()),
  DONE_STATES: new Set(['Done', 'Canceled']),
  INTAKE_STATES: [
    'Backlog',
    'Todo',
    'Pending',
    'Grooming',
    'Ready',
    'In Progress',
    'In Review',
    'Blocked',
  ],
  STATE_TONE: {},
  PRIORITY_TONE: {},
  STORY_LABELS: new Set(),
  SECTION_LABEL_TONE: {},
  priorityLabel: () => '',
  PROFILE_OPTIONS: [
    { value: 'admin', label: 'Admin' },
    { value: 'completeautomate', label: 'Complete Automate' },
    { value: 'vimalmenon', label: 'Vimal Menon' },
  ],
  DEFAULT_STORY_PROFILE: 'admin',
}));

const todoStory = (identifier: string): BacklogItem => ({
  identifier,
  title: 'A Todo story',
  state: 'Todo',
  priority: 3,
  assignee: null,
  parent: null,
  description: '',
  url: '',
  labels: [],
  deletable: true,
});

const story = (
  identifier: string,
  state: string,
  title: string,
  deletable = false
): BacklogItem => ({
  identifier,
  title,
  state,
  priority: 3,
  assignee: null,
  parent: null,
  description: '',
  url: '',
  labels: [],
  deletable,
});

const emptySpecs: StorySpecs = {
  identifier: 'COM-1',
  acceptance_criteria: '',
  test_notes: '',
  copilot_prompt: '',
  blocked_by: [],
  test_evidence: [],
  started_at: null,
  completed_at: null,
};

function makeCtx(
  overrides: {
    backlog?: BacklogItem[];
    backlogFilter?: BacklogFilter;
    dependencyMaps?: {
      blockedBy: Map<string, string[]>;
      blocks: Map<string, string[]>;
    };
    dependenciesLoaded?: boolean;
    error?: boolean;
    expandedId?: string | null;
    loadingBacklog?: boolean;
    page?: number;
    priorityFilter?: 'all' | number;
    profileFilter?: string;
    view?: BacklogView;
  } = {}
) {
  return {
    backlog: overrides.backlog ?? [],
    setBacklog: vi.fn(),
    dependencyMaps: overrides.dependencyMaps ?? {
      blockedBy: new Map(),
      blocks: new Map(),
    },
    dependenciesLoaded: overrides.dependenciesLoaded ?? true,
    dates: new Map(),
    loadingBacklog: overrides.loadingBacklog ?? false,
    error: overrides.error ?? false,
    setError: vi.fn(),
    expandedId: overrides.expandedId ?? null,
    setExpandedId: vi.fn(),
    backlogFilter: overrides.backlogFilter ?? 'active',
    setBacklogFilter: vi.fn(),
    priorityFilter: overrides.priorityFilter ?? 'all',
    setPriorityFilter: vi.fn(),
    profileFilter: overrides.profileFilter ?? 'all',
    setProfileFilter: vi.fn(),
    view: overrides.view ?? 'list',
    setView: vi.fn(),
    page: overrides.page ?? 0,
    setPage: vi.fn(),
    refreshBacklog: vi.fn(),
    loadDependencies: vi.fn(),
  };
}

function renderPage() {
  return render(
    <MemoryRouter>
      <BacklogPage />
    </MemoryRouter>
  );
}

function StatefulProfileFilterPage({
  backlog,
  onSetPage,
}: {
  backlog: BacklogItem[];
  onSetPage?: (page: number) => void;
}) {
  const [profileFilter, setProfileFilter] = useState('all');
  const [setPage] = useState(() => onSetPage ?? vi.fn());
  ctx.current = {
    ...makeCtx({ backlog, profileFilter, backlogFilter: 'active' }),
    setProfileFilter,
    setPage,
  };
  return <BacklogPage />;
}

function StatefulBacklogFiltersPage({ backlog }: { backlog: BacklogItem[] }) {
  const [backlogFilter, setBacklogFilter] = useState<BacklogFilter>('active');
  const [profileFilter, setProfileFilter] = useState('all');
  ctx.current = {
    ...makeCtx({ backlog, backlogFilter, profileFilter }),
    setBacklogFilter,
    setProfileFilter,
  };
  return <BacklogPage />;
}

function LocationProbe() {
  const location = useLocation();
  return <output data-testid="location">{`${location.pathname}${location.search}`}</output>;
}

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

beforeEach(() => {
  sharedProfile.current = null;
  ctx.current = makeCtx({ backlog: [todoStory('COM-1')] });
  vi.mocked(getMainStories).mockResolvedValue([]);
  vi.mocked(getStorySpecs).mockResolvedValue(emptySpecs);
  vi.mocked(suggestNext).mockResolvedValue({ recommendation: '', backlog: [], focus_mapped: true });
  vi.mocked(transitionStory)
    .mockReset()
    .mockImplementation(async (identifier, state) => ({ identifier, state }));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  setVisibility('visible');
});

describe('BacklogPage epic rollup view', () => {
  const epicA = story('MAIN-A', 'Todo', 'First epic');
  const childrenA = [
    story('A-4', 'Blocked', 'Blocked story'),
    story('A-2', 'In Progress', 'Current story'),
    story('A-1', 'Done', 'Completed story'),
    story('A-3', 'Grooming', 'Draft story'),
  ].map((item) => ({ ...item, parent: epicA.identifier }));
  const solo = todoStory('SOLO');

  it('sorts epics and children, counts terminal states, and places standalone stories last', () => {
    const items = [
      story('MAIN-B', 'Todo', 'Second epic'),
      { ...story('B-1', 'In Progress', 'Another story'), parent: 'MAIN-B' },
      ...childrenA,
      { ...story('A-6', 'Canceled', 'Canceled story'), parent: 'MAIN-A' },
      { ...todoStory('A-5'), parent: 'MAIN-A' },
      epicA,
    ];
    const groups = buildEpicRollup([...items, solo]);

    expect(groups.map(({ identifier }) => identifier)).toEqual(['MAIN-A', 'MAIN-B', '']);
    expect(groups[0]).toMatchObject({
      title: 'First epic',
      total: 6,
      done: 2,
      in_progress: 1,
      grooming: 1,
      blocked: 1,
    });
    expect(groups[0].children.map(({ identifier }) => identifier)).toEqual([
      'A-1',
      'A-2',
      'A-3',
      'A-4',
      'A-5',
      'A-6',
    ]);
    expect(groups[1]).toMatchObject({ title: 'Second epic', total: 1, in_progress: 1 });
    expect(groups[2]).toMatchObject({
      title: 'No epic',
      total: 1,
      children: [{ identifier: 'SOLO' }],
    });
    expect(buildEpicRollup(items).map(({ identifier }) => identifier)).toEqual([
      'MAIN-A',
      'MAIN-B',
    ]);
  });

  it('uses the parent identifier when the epic is missing and excludes unidentified stories', () => {
    const items = [
      { ...todoStory('A-1'), parent: 'MISSING' },
      { ...todoStory(''), parent: 'MISSING' },
      { ...todoStory(''), parent: 'EMPTY' },
      todoStory(''),
    ];
    expect(buildEpicRollup(items)).toMatchObject([
      { identifier: 'EMPTY', title: 'EMPTY', total: 0, children: [] },
      { identifier: 'MISSING', title: 'MISSING', total: 1, children: [{ identifier: 'A-1' }] },
    ]);
  });

  it('shows full epic counts and children despite the active status filter and a search with no matches', async () => {
    ctx.current = makeCtx({
      view: 'epics',
      backlogFilter: 'active',
      backlog: [epicA, ...childrenA, solo],
    });
    renderPage();
    await flushUpdates();

    expect(screen.queryByText(/^Showing \d+-\d+ of \d+$/)).not.toBeInTheDocument();
    fireEvent.change(screen.getByRole('textbox', { name: 'Search tickets' }), {
      target: { value: 'no matches' },
    });

    const epic = within(screen.getByRole('region', { name: 'MAIN-A epic rollup' }));
    expect(epic.getByRole('heading', { name: 'MAIN-A First epic' })).toBeVisible();
    for (const text of ['Done: 1', 'In Progress: 1', 'Grooming: 1', 'Blocked: 1', '1/4 done']) {
      expect(epic.getByText(text)).toBeVisible();
    }
    const progress = epic.getByRole('progressbar', { name: 'MAIN-A completion' });
    expect(progress).toHaveAttribute('aria-valuenow', '1');
    expect(progress).toHaveAttribute('aria-valuemax', '4');

    // Children are contracted by default.
    expect(epic.queryByText(childrenA[0].title)).not.toBeInTheDocument();

    const toggle = epic.getByRole('button');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');

    for (const { identifier, title } of childrenA) {
      expect(epic.getByText(identifier)).toBeVisible();
      expect(epic.getByText(title)).toBeVisible();
    }

    // The "No epic" group is also contracted by default; expand it to see SOLO.
    const noEpic = within(screen.getByRole('region', { name: 'No epic rollup' }));
    fireEvent.click(noEpic.getByRole('button'));
    expect(noEpic.getByText('SOLO')).toBeVisible();
  });

  it('collapses an expanded epic back to its summary', async () => {
    ctx.current = makeCtx({ view: 'epics', backlog: [epicA, ...childrenA, solo] });
    renderPage();
    await flushUpdates();

    const epic = within(screen.getByRole('region', { name: 'MAIN-A epic rollup' }));
    const toggle = epic.getByRole('button');
    fireEvent.click(toggle);
    expect(epic.getByText(childrenA[0].title)).toBeVisible();

    fireEvent.click(toggle);
    expect(epic.queryByText(childrenA[0].title)).not.toBeInTheDocument();
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows the epic rollup empty state when the backlog is empty', async () => {
    ctx.current = makeCtx({ view: 'epics', backlog: [] });
    renderPage();
    await flushUpdates();

    expect(screen.getByText('No epic rollup data yet.')).toBeVisible();
  });

  it('opens the epic rollup from the URL', async () => {
    ctx.current = null;
    vi.mocked(getBacklog).mockResolvedValueOnce([epicA, ...childrenA]);
    render(
      <MemoryRouter initialEntries={['/stories/backlog?view=epics']}>
        <ProductOwnerDataProvider>
          <BacklogPage />
        </ProductOwnerDataProvider>
      </MemoryRouter>
    );

    expect(await screen.findByRole('region', { name: 'MAIN-A epic rollup' })).toBeVisible();
    expect(screen.getByRole('tab', { name: 'By epic' })).toHaveAttribute('aria-selected', 'true');
  });
});

it('opens the selected QA story on its refreshed Backlog page', async () => {
  const reviewStories = Array.from({ length: 11 }, (_, index) => {
    const id = `COM-${String(index + 10)}`;
    return story(id, 'In Review', `Review ${id}`);
  });
  const target = reviewStories[10];
  const refresh = deferred<BacklogItem[]>();
  vi.mocked(getBacklog)
    .mockResolvedValueOnce([
      { ...reviewStories[0], state: 'In Progress' },
      ...reviewStories.slice(1),
    ])
    .mockReturnValueOnce(refresh.promise);
  ctx.current = null;

  function PreviousPage() {
    const navigate = useNavigate();
    const { backlog, setBacklogFilter, setPriorityFilter, setView, setPage, setExpandedId } =
      useProductOwnerData();
    return (
      <button
        disabled={backlog.length === 0}
        onClick={() => {
          setBacklogFilter('done');
          setPriorityFilter(1);
          setView('grouped');
          setPage(4);
          setExpandedId('COM-10');
          navigate('/stories/qa-review');
        }}
      >
        Open QA queue ({backlog.length})
      </button>
    );
  }

  render(
    <MemoryRouter>
      <ProductOwnerDataProvider>
        <Routes>
          <Route path="/" element={<PreviousPage />} />
          <Route path="/stories/qa-review" element={<StoryQaReviewQueuePage />} />
          <Route path="/stories/backlog" element={<BacklogPage />} />
        </Routes>
      </ProductOwnerDataProvider>
    </MemoryRouter>
  );
  fireEvent.click(await screen.findByRole('button', { name: 'Open QA queue (11)' }));
  const title = await screen.findByText(target.title);
  expect(screen.getByRole('button', { name: 'Refresh' }).getAttribute('aria-busy')).toBe('true');
  fireEvent.click(within(title.closest('li')!).getByRole('link', { name: 'Review in Backlog' }));
  refresh.resolve(reviewStories);
  expect(await screen.findByRole('region', { name: 'Quality Analyst review' })).toBeTruthy();
  expect(screen.getByText('Showing 11-11 of 11')).toBeTruthy();
  expect(screen.queryByText('Review COM-10')).toBeNull();
  expect(getStorySpecs).toHaveBeenCalledWith(target.identifier);
});

describe('BacklogPage created by', () => {
  it('shows the creator in the list and after expanding the story', async () => {
    const context = makeCtx({
      backlogFilter: 'all',
      backlog: [{ ...story('COM-1', 'Todo', 'Created by story'), created_by: 'elara' }],
    });
    context.setExpandedId.mockImplementation((id) => {
      ctx.current = { ...context, expandedId: id };
    });
    ctx.current = context;
    const { rerender } = renderPage();

    expect(screen.getByText('Created by elara')).toBeTruthy();
    expect(screen.queryByText('Created by: elara')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /COM-1.*Created by story/ }));
    rerender(
      <MemoryRouter>
        <BacklogPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Created by: elara')).toBeTruthy();
  });

  it('shows the creator inside the board column card', () => {
    ctx.current = makeCtx({
      view: 'board',
      backlogFilter: 'all',
      backlog: [{ ...story('COM-1', 'Todo', 'Board story'), created_by: 'maria' }],
    });
    renderPage();

    const card = screen.getByRole('button', { name: /Board story/ });
    expect(card.closest('section')?.querySelector('h4')?.textContent).toContain('Todo');
    expect(within(card).getByText('Created by maria')).toBeTruthy();
  });

  it.each([null, '', '   '])(
    'shows Unknown in the grouped row and details for creator %j',
    async (created_by) => {
      ctx.current = makeCtx({
        view: 'grouped',
        backlogFilter: 'all',
        backlog: [{ ...story('COM-1', 'Todo', 'Grouped story'), created_by }],
        expandedId: 'COM-1',
      });
      renderPage();

      expect(screen.getByText('Created by Unknown')).toBeTruthy();
      expect(await screen.findByText('Created by: Unknown')).toBeTruthy();
    }
  );
});

describe('BacklogPage todo flow', () => {
  it('todo filter shows only Todo stories', () => {
    ctx.current = makeCtx({
      backlogFilter: 'todo',
      backlog: [
        todoStory('COM-1'),
        {
          ...todoStory('COM-2'),
          title: 'A Backlog story',
          state: 'Backlog',
        },
      ],
    });

    render(
      <MemoryRouter>
        <BacklogPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/A Todo story/)).toBeTruthy();
    expect(screen.queryByText(/A Backlog story/)).toBeNull();
  });

  it('Pick this now button visible for a Todo story', () => {
    ctx.current = makeCtx({
      backlogFilter: 'todo',
      backlog: [todoStory('COM-1')],
      expandedId: 'COM-1',
    });

    render(
      <MemoryRouter>
        <BacklogPage />
      </MemoryRouter>
    );

    expect(screen.getAllByRole('button', { name: /Pick this now/ }).length).toBeGreaterThan(0);
  });

  it('Pick this now hidden for In Progress story', () => {
    ctx.current = makeCtx({
      backlogFilter: 'inprogress',
      backlog: [
        {
          ...todoStory('COM-1'),
          state: 'In Progress',
        },
      ],
      expandedId: 'COM-1',
    });

    render(
      <MemoryRouter>
        <BacklogPage />
      </MemoryRouter>
    );

    expect(screen.queryByRole('button', { name: /Pick this now/ })).toBeNull();
  });
});

describe('BacklogPage delete flow', () => {
  it('Delete button visible for an expanded story', () => {
    ctx.current = makeCtx({
      backlog: [todoStory('COM-1')],
      expandedId: 'COM-1',
      backlogFilter: 'todo',
    });

    renderPage();

    expect(screen.getAllByRole('button', { name: /Delete/ }).length).toBeGreaterThan(0);
  });

  it('disables Delete with an explanation for completed stories without status actions', () => {
    ctx.current = makeCtx({
      backlog: [story('COM-1', 'Done', 'A completed story')],
      expandedId: 'COM-1',
      backlogFilter: 'done',
    });

    renderPage();

    const button = screen.getByRole('button', { name: 'Delete' }) as HTMLButtonElement;
    expect(button).toBeTruthy();
    expect(button.disabled).toBe(true);
    const describedBy = button.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
    const explanation = describedBy ? document.getElementById(describedBy) : null;
    expect(explanation?.textContent).toMatch(/Done story cannot be retired/);
    expect(explanation?.textContent).toMatch(/leaf stories with a parent/);
    expect(button.getAttribute('title')).toBe(explanation?.textContent);
    expect(screen.queryByRole('button', { name: 'Submit for review' })).toBeNull();
    expect(screen.queryByLabelText('Priority')).toBeNull();
  });

  it('confirming Delete calls deleteStory', async () => {
    const originalConfirm = window.confirm;
    window.confirm = vi.fn().mockReturnValue(true);
    vi.mocked(deleteStory).mockClear();
    vi.mocked(deleteStory).mockResolvedValue({ identifier: 'COM-1', deleted: true });
    ctx.current = makeCtx({
      backlog: [todoStory('COM-1')],
      expandedId: 'COM-1',
      backlogFilter: 'todo',
    });

    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /Delete/ }));

    await waitFor(() => expect(vi.mocked(deleteStory)).toHaveBeenCalledWith('COM-1'));
    window.confirm = originalConfirm;
  });

  it('cancelling Delete does not call deleteStory', () => {
    const originalConfirm = window.confirm;
    window.confirm = vi.fn().mockReturnValue(false);
    vi.mocked(deleteStory).mockClear();
    ctx.current = makeCtx({
      backlog: [todoStory('COM-1')],
      expandedId: 'COM-1',
      backlogFilter: 'todo',
    });

    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /Delete/ }));

    expect(vi.mocked(deleteStory)).not.toHaveBeenCalled();
    window.confirm = originalConfirm;
  });
});

describe('StoriesPage/BacklogPage profile filtering and EmptyNote empty state (COM-2975)', () => {
  it('follows the shared profile on mount and switch, and publishes only named selections', async () => {
    const setActiveProfile = vi.fn();
    const setPage = vi.fn();
    sharedProfile.current = { activeProfile: 'completeautomate', setActiveProfile };
    const items = [
      { ...todoStory('COM-1'), title: 'Admin story', labels: ['profile:admin'] },
      {
        ...todoStory('COM-2'),
        title: 'Completeautomate story',
        labels: ['profile:completeautomate'],
      },
      { ...todoStory('COM-3'), title: 'Vimalmenon story', labels: ['profile:vimalmenon'] },
    ];
    const page = () => (
      <MemoryRouter>
        <StatefulProfileFilterPage backlog={items} onSetPage={setPage} />
      </MemoryRouter>
    );
    const { rerender } = render(page());
    await screen.findByText('Completeautomate story');
    fireEvent.click(screen.getByText('Filters'));
    const select = screen.getByRole('combobox', { name: 'Backlog profile' });
    expect(select).toHaveTextContent('Complete Automate');
    expect(screen.queryByText('Admin story')).toBeNull();
    expect(screen.queryByText('Vimalmenon story')).toBeNull();

    setPage.mockClear();
    sharedProfile.current = { activeProfile: 'vimalmenon', setActiveProfile };
    rerender(page());
    expect(select).toHaveTextContent('Vimal Menon');
    expect(screen.getByText('Vimalmenon story')).toBeVisible();
    expect(screen.queryByText('Completeautomate story')).toBeNull();
    expect(setPage).toHaveBeenCalledWith(0);

    await chooseSelectOption(select, 'Complete Automate');
    expect(select).toHaveTextContent('Complete Automate');
    expect(setActiveProfile).toHaveBeenCalledExactlyOnceWith('completeautomate');
    setPage.mockClear();

    await chooseSelectOption(select, 'All');
    expect(select).toHaveTextContent(/^All$/);
    expect(setPage).toHaveBeenCalledWith(0);
    expect(setActiveProfile).toHaveBeenCalledTimes(1);
    for (const { title } of items) expect(screen.getByText(title)).toBeVisible();
  });

  it('names the empty profile and clears only the backlog profile filter', async () => {
    const setActiveProfile = vi.fn();
    sharedProfile.current = { activeProfile: 'admin', setActiveProfile };
    const items = [
      {
        ...todoStory('COM-1'),
        title: 'Completeautomate story',
        labels: ['profile:completeautomate'],
      },
    ];
    render(
      <MemoryRouter initialEntries={['/stories/backlog?profile=admin']}>
        <LocationProbe />
        <StatefulProfileFilterPage backlog={items} />
      </MemoryRouter>
    );

    const message = await screen.findByText('No stories in the selected profile', { exact: false });
    expect(message).toHaveTextContent('No stories in the selected profile Admin.');
    expect(screen.getByText('No stories match the current filter.')).toBeVisible();
    fireEvent.click(screen.getByText('Filters'));
    const select = screen.getByRole('combobox', { name: 'Backlog profile' });
    expect(select).toHaveTextContent('Admin');

    fireEvent.click(screen.getByRole('button', { name: 'Clear profile filter' }));
    expect(select).toHaveTextContent(/^All$/);
    expect(screen.getByText('Completeautomate story')).toBeVisible();
    expect(screen.getByTestId('location')).toHaveTextContent('/stories/backlog?profile=admin');
    expect(setActiveProfile).not.toHaveBeenCalled();
  });

  it('selecting a profile shows only matching profile:* stories and clearing restores the full list', async () => {
    const items = [
      { ...todoStory('COM-1'), title: 'Ops story', labels: ['profile:ops'] },
      { ...todoStory('COM-2'), title: 'Design story', labels: ['profile:design'] },
      { ...todoStory('COM-3'), title: 'Unlabelled story', labels: ['Backend'] },
    ];
    render(
      <MemoryRouter>
        <StatefulProfileFilterPage backlog={items} />
      </MemoryRouter>
    );

    for (const { title } of items) expect(screen.getByText(title)).toBeTruthy();

    fireEvent.click(screen.getByText('Filters'));
    const select = screen.getByRole('combobox', { name: 'Backlog profile' });
    await chooseSelectOption(select, 'ops');

    expect(screen.getByText('Ops story')).toBeTruthy();
    expect(screen.queryByText('Design story')).toBeNull();
    expect(screen.queryByText('Unlabelled story')).toBeNull();
    expect(select).toHaveTextContent('ops');

    await chooseSelectOption(select, 'All');

    for (const { title } of items) expect(screen.getByText(title)).toBeTruthy();
    expect(select).toHaveTextContent(/^All$/);
  });

  it('renders shared EmptyNote for empty filtered results and clears the profile filter from the empty state', async () => {
    const items = [
      { ...todoStory('COM-1'), title: 'Design story', labels: ['profile:design'] },
      { ...todoStory('COM-2'), title: 'Admin story', labels: ['profile:admin'] },
    ];
    render(
      <MemoryRouter>
        <StatefulProfileFilterPage backlog={items} />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByText('Filters'));
    const select = screen.getByRole('combobox', { name: 'Backlog profile' });
    await chooseSelectOption(select, 'Vimal Menon');

    const emptyMessage = 'No stories match the current filter.';
    const note = (await screen.findByText(emptyMessage)).closest<HTMLElement>('.border-dashed');
    assert(note);
    expect(screen.getByRole('combobox', { name: 'Backlog profile' })).toBe(select);
    expect(select).toBeEnabled();
    expect(select).toHaveTextContent('Vimal Menon');
    expect(screen.queryByText('Design story')).toBeNull();
    expect(screen.queryByText('Admin story')).toBeNull();

    fireEvent.click(within(note).getByRole('button', { name: 'Clear filters' }));

    expect(screen.getByText('Design story')).toBeTruthy();
    expect(screen.getByText('Admin story')).toBeTruthy();
    expect(screen.queryByText(emptyMessage)).toBeNull();
    expect(select).toHaveTextContent(/^All$/);
  });

  it('names active filters in text and Badges, wraps long values, and exposes a min-h-11 Clear filters button', async () => {
    const longEpicId = 'EPIC-WITH-A-VERY-LONG-NAME-THAT-MUST-WRAP-ON-MOBILE-375PX';
    const items: BacklogItem[] = [
      {
        ...todoStory(longEpicId),
        title: 'Epic with long title for wrapping',
        labels: ['profile:admin'],
      },
      {
        ...todoStory('COM-2'),
        title: 'Child story',
        parent: longEpicId,
        labels: ['profile:admin'],
      },
    ];
    render(
      <MemoryRouter>
        <StatefulBacklogFiltersPage backlog={items} />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByText('Filters'));
    await chooseSelectOption(
      screen.getByRole('combobox', { name: 'Backlog epic' }),
      `${longEpicId} — Epic with long title for wrapping`
    );
    await chooseSelectOption(
      screen.getByRole('combobox', { name: 'Backlog profile' }),
      'Vimal Menon'
    );

    const note = (
      await screen.findByText('No stories match the current filter.')
    ).closest<HTMLElement>('[role="status"]');
    assert(note);
    expect(note.getAttribute('role')).toBe('status');
    expect(note.closest('section')?.getAttribute('aria-live')).toBe('polite');

    const activeText = screen.getByText(/Active filters:/);
    expect(activeText.textContent).toContain('Profile: Vimal Menon');
    expect(activeText.textContent).toContain(`Epic: ${longEpicId}`);
    expect(activeText.className).toContain('min-w-0');
    expect(activeText.className).toContain('break-words');
    expect(activeText.className).toContain('wrap-anywhere');

    const profileBadge = screen.getByText('Profile: Vimal Menon');
    expect(profileBadge.tagName).toBe('SPAN');
    expect(profileBadge.className).toContain('min-w-0');
    expect(profileBadge.className).toContain('whitespace-normal');
    expect(profileBadge.className).toContain('break-words');

    const longBadge = screen.getByText(`Epic: ${longEpicId} — Epic with long title for wrapping`);
    expect(longBadge.className).toContain('min-w-0');
    expect(longBadge.parentElement?.className).toContain('flex-wrap');
    expect(longBadge.parentElement?.className).toContain('min-w-0');
    expect(longBadge.parentElement?.className).toContain('break-words');

    const clear = within(note).getByRole('button', { name: 'Clear filters' });
    expect(clear.className).toContain('min-h-11');
    expect(clear.className).toContain('w-full');
    expect(clear.className).toContain('sm:w-auto');
  });

  it('Clear filters resets status, epic, and profile filters, restores rows, and drops URL status params', async () => {
    const longEpicId = 'EPIC-WRAP-CHECK';
    const items: BacklogItem[] = [
      {
        ...todoStory(longEpicId),
        title: 'Epic with long title for wrapping',
        labels: ['profile:admin'],
      },
      {
        ...todoStory('COM-2'),
        title: 'Child story',
        parent: longEpicId,
        labels: ['profile:admin'],
      },
    ];
    render(
      <MemoryRouter initialEntries={['/stories/backlog?status=done&story=COM-2']}>
        <LocationProbe />
        <StatefulBacklogFiltersPage backlog={items} />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByText('Filters'));
    await chooseSelectOption(
      screen.getByRole('combobox', { name: 'Backlog epic' }),
      `${longEpicId} — Epic with long title for wrapping`
    );
    await chooseSelectOption(screen.getByRole('combobox', { name: 'Backlog profile' }), 'Admin');

    const emptyMessage = 'No stories match the current filter.';
    const note = (await screen.findByText(emptyMessage)).closest<HTMLElement>('[role="status"]');
    assert(note);
    expect(screen.getByText(/Active filters:/).textContent).toContain('Status: Done');
    expect(screen.queryByText('Child story')).toBeNull();

    fireEvent.click(within(note).getByRole('button', { name: 'Clear filters' }));

    await waitFor(() => expect(screen.queryByText(emptyMessage)).toBeNull());
    expect(screen.getByText('Child story')).toBeTruthy();
    expect(screen.getByRole('combobox', { name: 'Backlog profile' })).toHaveTextContent(/^All$/);
    expect(screen.getByRole('combobox', { name: 'Backlog epic' })).toHaveTextContent(/^All$/);
    expect(screen.getByRole('combobox', { name: 'Backlog status' })).toHaveTextContent(/^Active$/);
    expect(screen.getByTestId('location').textContent).toBe('/stories/backlog?story=COM-2');
  });
});

describe('BacklogPage filters', () => {
  it('folds filters by default while keeping the selection and search visible', async () => {
    const context = makeCtx({
      backlog: [{ ...todoStory('COM-1'), priority: 2 }, todoStory('COM-2')],
      backlogFilter: 'todo',
      priorityFilter: 2,
      view: 'board',
    });
    ctx.current = context;
    renderPage();

    const summary = screen.getByText('Filters').closest('summary');
    const details = summary?.closest('details');
    expect(details?.open).toBe(false);
    expect(summary?.textContent).toContain('Status: Todo');
    expect(summary?.textContent).toContain('Priority: High');
    expect(summary?.textContent).toContain('1 of 2 tickets match');
    expect(summary?.textContent).not.toContain('View');
    const viewTabs = screen.getByRole('tablist', { name: 'Backlog view' });
    expect(viewTabs.closest('details')).toBeNull();
    expect(within(viewTabs).getByRole('tab', { name: 'Board', selected: true })).toBeTruthy();
    expect(screen.getByRole('textbox', { name: 'Search tickets' })).toBeTruthy();

    fireEvent.click(screen.getByText('Filters'));
    expect(details?.open).toBe(true);
    await chooseSelectOption(screen.getByRole('combobox', { name: 'Backlog status' }), 'Done');
    expect(context.setBacklogFilter).toHaveBeenCalledWith('done');
    expect(context.setPage).toHaveBeenCalledWith(0);
    fireEvent.click(screen.getByText('Filters'));
    expect(details?.open).toBe(false);
  });

  it('renders the mobile-friendly status and priority selects', () => {
    ctx.current = makeCtx({ backlogFilter: 'todo' });
    renderPage();

    fireEvent.click(screen.getByText('Filters'));
    const status = screen.getByRole('combobox', { name: 'Backlog status' });
    const priority = screen.getByRole('combobox', { name: 'Backlog priority' });
    expect(status).toHaveTextContent(/^Todo$/);
    expect(status.classList.contains('w-full')).toBe(true);
    expect(priority).toHaveTextContent(/^All$/);
    expect(priority.classList.contains('min-h-11')).toBe(true);
  });

  it('groups the responsive profile select and lists built-in and discovered profiles in order', async () => {
    ctx.current = makeCtx({
      backlog: [
        { ...todoStory('COM-1'), labels: ['profile:ops'] },
        { ...todoStory('COM-2'), labels: ['profile:design'] },
        { ...todoStory('COM-3'), labels: ['profile:ops'] },
        { ...todoStory('COM-4'), labels: ['profile:admin'] },
      ],
    });
    renderPage();

    fireEvent.click(screen.getByText('Filters'));
    const select = screen.getByRole('combobox', { name: 'Backlog profile' });
    const fieldset = select.closest('fieldset');
    expect(fieldset).toBe(screen.getByRole('group', { name: 'Profile' }));
    expect(fieldset?.querySelector('legend')?.textContent).toBe('Profile');
    expect([...select.classList]).toEqual(
      expect.arrayContaining(['min-h-11', 'w-full', 'sm:w-auto'])
    );
    expect(select.className).not.toMatch(/(?:^|[\s:])(?:w|min-w|max-w|basis)-\[\d+(?:\.\d+)?px\]/);
    expect(select).toHaveTextContent(/^All$/);
    const user = userEvent.setup();
    await user.click(select);
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'All',
      'Admin',
      'Complete Automate',
      'Vimal Menon',
      'ops',
      'design',
    ]);
    expect(screen.getByRole('option', { name: 'All', selected: true })).toBeVisible();
    await user.keyboard('{Escape}');
  });

  it('sets the profile filter and resets pagination when the selection changes', async () => {
    const context = makeCtx({ page: 2 });
    ctx.current = context;
    renderPage();

    fireEvent.click(screen.getByText('Filters'));
    context.setPage.mockClear();
    await chooseSelectOption(
      screen.getByRole('combobox', { name: 'Backlog profile' }),
      'Vimal Menon'
    );

    expect(context.setProfileFilter).toHaveBeenCalledWith('vimalmenon');
    expect(context.setPage).toHaveBeenCalledWith(0);
  });

  it('filters stories by profile:* label and hides stories with other profiles', () => {
    ctx.current = makeCtx({
      profileFilter: 'ops',
      backlog: [
        { ...todoStory('COM-1'), title: 'Ops story', labels: ['profile:ops'] },
        { ...todoStory('COM-2'), title: 'Design story', labels: ['profile:design'] },
        { ...todoStory('COM-3'), title: 'Unlabelled story', labels: ['Backend'] },
      ],
    });
    renderPage();

    expect(screen.getByText('Ops story')).toBeTruthy();
    expect(screen.queryByText('Design story')).toBeNull();
    expect(screen.queryByText('Unlabelled story')).toBeNull();
  });

  it('unwraps a ListResponse {items:[...]} before filtering by profile label', () => {
    const payload = {
      items: [
        { ...todoStory('COM-1'), labels: ['profile:ops'] },
        { ...todoStory('COM-2'), labels: ['profile:design'] },
      ],
    };
    const unwrapped = unwrapListResponse<BacklogItem>(payload);
    expect(unwrapped.map((item) => item.identifier)).toEqual(['COM-1', 'COM-2']);
    expect(
      unwrapped.filter((item) => matchesProfileFilter(item, 'ops')).map((item) => item.identifier)
    ).toEqual(['COM-1']);
  });

  it('renders and selects the Ready status filter', async () => {
    const context = makeCtx({ backlogFilter: 'active' });
    ctx.current = context;
    renderPage();

    fireEvent.click(screen.getByText('Filters'));
    await chooseSelectOption(screen.getByRole('combobox', { name: 'Backlog status' }), 'Ready');

    expect(context.setBacklogFilter).toHaveBeenCalledWith('ready');
    expect(context.setPage).toHaveBeenCalledWith(0);
  });

  it('renders and selects the Grooming status filter', async () => {
    const context = makeCtx({ backlogFilter: 'active' });
    ctx.current = context;
    renderPage();

    fireEvent.click(screen.getByText('Filters'));
    await chooseSelectOption(screen.getByRole('combobox', { name: 'Backlog status' }), 'Grooming');

    expect(context.setBacklogFilter).toHaveBeenCalledWith('grooming');
    expect(context.setPage).toHaveBeenCalledWith(0);
  });

  it('selecting the Grooming status filter filters the list to grooming stories', async () => {
    const context = makeCtx({
      backlogFilter: 'active',
      backlog: [story('COM-GROOM', 'Grooming', 'Awaiting grooming'), todoStory('COM-TODO')],
    });
    ctx.current = context;
    const view = renderPage();

    expect(screen.getByText('Awaiting grooming')).toBeTruthy();

    fireEvent.click(screen.getByText('Filters'));
    await chooseSelectOption(screen.getByRole('combobox', { name: 'Backlog status' }), 'Grooming');

    expect(context.setBacklogFilter).toHaveBeenCalledWith('grooming');
    expect(context.setPage).toHaveBeenCalledWith(0);

    ctx.current = makeCtx({
      backlogFilter: 'grooming',
      backlog: [story('COM-GROOM', 'Grooming', 'Awaiting grooming'), todoStory('COM-TODO')],
    });
    view.rerender(
      <MemoryRouter>
        <BacklogPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('combobox', { name: 'Backlog status' })).toHaveTextContent(
      /^Grooming$/
    );
    expect(screen.getByText('Awaiting grooming')).toBeTruthy();
    expect(screen.queryByText(/A Todo story/)).toBeNull();
    expect(screen.getByText('Showing 1-1 of 1')).toBeTruthy();
  });

  it('grooming filter shows only Grooming stories', () => {
    ctx.current = makeCtx({
      backlogFilter: 'grooming',
      backlog: [story('COM-GROOM', 'Grooming', 'Awaiting grooming'), todoStory('COM-TODO')],
    });

    renderPage();

    expect(screen.getByText('Awaiting grooming')).toBeTruthy();
    expect(screen.queryByText(/A Todo story/)).toBeNull();
  });

  it('selects each view with Filters closed and priority after opening Filters', async () => {
    const context = makeCtx();
    ctx.current = context;
    renderPage();

    const filters = screen.getByText('Filters');
    const details = filters.closest('details');
    const viewTabs = screen.getByRole('tablist', { name: 'Backlog view' });
    expect(viewTabs.closest('details')).toBeNull();
    expect(details?.open).toBe(false);
    for (const [label, value] of [
      ['List', 'list'],
      ['Board', 'board'],
      ['By main story', 'grouped'],
      ['Readiness', 'readiness'],
      ['By epic', 'epics'],
    ]) {
      const tab = within(viewTabs).getByRole('tab', { name: label });
      expect(tab.classList.contains('min-h-11')).toBe(true);
      context.setView.mockClear();
      context.setPage.mockClear();
      fireEvent.click(tab);
      expect(context.setView).toHaveBeenCalledWith(value);
      expect(context.setPage).toHaveBeenCalledWith(0);
    }
    expect(details?.open).toBe(false);

    fireEvent.click(filters);
    context.setPage.mockClear();
    await chooseSelectOption(screen.getByRole('combobox', { name: 'Backlog priority' }), 'Urgent');
    expect(context.setPriorityFilter).toHaveBeenCalledWith(1);
    expect(context.setPage).toHaveBeenCalledWith(0);
  });

  it('ready filter shows only Ready stories', () => {
    ctx.current = makeCtx({
      backlogFilter: 'ready',
      backlog: [story('COM-READY', 'Ready', 'Ready story'), todoStory('COM-TODO')],
    });

    renderPage();

    expect(screen.getByText(/Ready story/)).toBeTruthy();
    expect(screen.queryByText(/A Todo story/)).toBeNull();
  });

  it('active filter hides Done and Canceled', () => {
    ctx.current = makeCtx({
      backlogFilter: 'active',
      backlog: [
        story('COM-ACTIVE', 'Todo', 'Todo one'),
        story('COM-DONE', 'Done', 'Done one'),
        story('COM-CANCELED', 'Canceled', 'Canceled one'),
      ],
    });

    renderPage();

    expect(screen.getByText(/Todo one/)).toBeTruthy();
    expect(screen.queryByText(/Done one/)).toBeNull();
    expect(screen.queryByText(/Canceled one/)).toBeNull();
  });

  it('done filter shows only Done/Canceled', () => {
    ctx.current = makeCtx({
      backlogFilter: 'done',
      backlog: [
        story('COM-TODO', 'Todo', 'Todo one'),
        {
          ...story('COM-OLD', 'Done', 'Older completion'),
          completed_at: '2026-01-01T00:00:00Z',
        },
        {
          ...story('COM-NEW', 'Canceled', 'Newer completion'),
          completed_at: '2026-02-01T00:00:00Z',
        },
        story('COM-NODATE', 'Done', 'No completion date'),
      ],
    });

    renderPage();

    expect(screen.getByText(/Older completion/)).toBeTruthy();
    expect(screen.getByText(/Newer completion/)).toBeTruthy();
    expect(screen.getByText(/No completion date/)).toBeTruthy();
    expect(screen.queryByText(/Todo one/)).toBeNull();
    expect(
      screen.getAllByRole('listitem').map((item) => item.textContent?.match(/COM-[A-Z]+/)?.[0])
    ).toEqual(['COM-NEW', 'COM-OLD', 'COM-NODATE']);
  });

  it('inprogress filter shows only In Progress', () => {
    ctx.current = makeCtx({
      backlogFilter: 'inprogress',
      backlog: [
        story('COM-INPROG', 'In Progress', 'InProg one'),
        story('COM-TODO', 'Todo', 'Todo one'),
      ],
    });

    renderPage();

    expect(screen.getByText(/InProg one/)).toBeTruthy();
    expect(screen.queryByText(/Todo one/)).toBeNull();
  });

  it('filters to In Review stories only', () => {
    ctx.current = makeCtx({
      backlogFilter: 'inreview',
      backlog: [
        story('COM-R1', 'In Review', 'Awaiting QA sign-off'),
        story('COM-W1', 'In Progress', 'Still implementing'),
        story('COM-D1', 'Done', 'Already signed off'),
      ],
    });
    renderPage();

    expect(screen.getByText('Awaiting QA sign-off')).toBeTruthy();
    expect(screen.queryByText('Still implementing')).toBeNull();
    expect(screen.queryByText('Already signed off')).toBeNull();
  });

  it('all filter shows every state', () => {
    ctx.current = makeCtx({
      backlogFilter: 'all',
      backlog: [
        story('COM-TODO', 'Todo', 'All Todo one'),
        story('COM-BACKLOG', 'Backlog', 'All Backlog one'),
        story('COM-DONE', 'Done', 'All Done one'),
      ],
    });

    renderPage();

    expect(screen.getByText(/All Todo one/)).toBeTruthy();
    expect(screen.getByText(/All Backlog one/)).toBeTruthy();
    expect(screen.getByText(/All Done one/)).toBeTruthy();
  });

  it('blocked filter shows only Blocked stories', () => {
    ctx.current = makeCtx({
      backlogFilter: 'blocked',
      backlog: [
        story('COM-BLOCKED', 'Blocked', 'Blocked one'),
        story('COM-TODO', 'Todo', 'Todo one'),
      ],
    });

    renderPage();

    expect(screen.getByText(/Blocked one/)).toBeTruthy();
    expect(screen.queryByText(/Todo one/)).toBeNull();
  });
});

describe('BacklogPage retire guard (COM-961)', () => {
  it.each(['In Progress', 'Blocked', 'Done', 'Canceled', 'Archived'])(
    'disables Delete with an accessible explanation for %s stories',
    (state) => {
      ctx.current = makeCtx({
        backlog: [{ ...story('COM-X', state, `${state} story`), deletable: false }],
        expandedId: 'COM-X',
        backlogFilter: 'all',
      });

      renderPage();

      const button = screen.getByRole('button', { name: 'Delete' }) as HTMLButtonElement;
      expect(button.disabled).toBe(true);
      const describedBy = button.getAttribute('aria-describedby');
      expect(describedBy).toBeTruthy();
      const explanation = describedBy ? document.getElementById(describedBy) : null;
      expect(explanation?.textContent).toMatch(new RegExp(`${state} story cannot be retired`));
      expect(explanation?.textContent).toMatch(
        /Only Backlog, Todo, or Ready leaf stories with a parent can be retired/
      );
      expect(button.getAttribute('title')).toBe(explanation?.textContent);
    }
  );

  it('disables Delete for a parentless or non-leaf story reported by the API', () => {
    vi.mocked(deleteStory).mockClear();
    ctx.current = makeCtx({
      backlog: [{ ...story('COM-X', 'Todo', 'Leaf only story'), deletable: false }],
      expandedId: 'COM-X',
      backlogFilter: 'todo',
    });

    renderPage();
    const button = screen.getByRole('button', { name: 'Delete' }) as HTMLButtonElement;

    expect(button.disabled).toBe(true);
    expect(screen.getByText(/cannot be retired/)).toBeTruthy();
    expect(screen.getByText(/leaf stories with a parent/)).toBeTruthy();
    fireEvent.click(button);
    expect(vi.mocked(deleteStory)).not.toHaveBeenCalled();
  });

  it.each(['Backlog', 'Todo', 'Ready'])(
    'keeps Delete enabled for a deletable %s leaf story with a parent',
    (state) => {
      ctx.current = makeCtx({
        backlog: [
          {
            ...story('COM-D', state, 'Retirable story'),
            parent: 'COM-100',
            deletable: true,
          },
        ],
        expandedId: 'COM-D',
        backlogFilter: 'all',
      });

      renderPage();

      const button = screen.getByRole('button', { name: 'Delete' }) as HTMLButtonElement;
      expect(button.disabled).toBe(false);
      expect(button.getAttribute('aria-describedby')).toBeNull();
      expect(document.getElementById('retire-help-COM-D')).toBeNull();
    }
  );
});

describe('BacklogPage pagination', () => {
  it('renders and advances pagination controls', () => {
    const context = makeCtx({
      backlog: Array.from({ length: 12 }, (_, index) => todoStory(`COM-${index + 1}`)),
    });
    ctx.current = context;

    renderPage();

    const previous = screen.getByRole('button', { name: 'Previous page' });
    const next = screen.getByRole('button', { name: 'Next page' });

    expect(previous).toBeTruthy();
    expect(next).toBeTruthy();
    expect(screen.getByText('1 / 2')).toBeTruthy();
    expect((previous as HTMLButtonElement).disabled).toBe(true);
    expect((next as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(next);
    expect(context.setPage).toHaveBeenCalledWith(1);
  });

  it('collapses filters when advancing pages', () => {
    const context = makeCtx({
      backlog: Array.from({ length: 12 }, (_, index) => todoStory(`COM-${index + 1}`)),
    });
    ctx.current = context;

    renderPage();

    const details = screen.getByText('Filters').closest('summary')?.closest('details');
    expect(details).toBeTruthy();
    fireEvent.click(screen.getByText('Filters'));
    expect(details?.open).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));

    expect(details?.open).toBe(false);
    expect(context.setPage).toHaveBeenCalledWith(1);
  });
});

describe('BacklogPage ticket search', () => {
  it.each(['COM-855', ' com 855 ', '855'])('finds a ticket by %s across pages', (query) => {
    const context = makeCtx({
      backlog: [
        ...Array.from({ length: 10 }, (_, i) => todoStory(`COM-${i}`)),
        todoStory('COM-855'),
      ],
      page: 1,
    });
    ctx.current = context;
    renderPage();

    fireEvent.change(screen.getByRole('textbox', { name: 'Search tickets' }), {
      target: { value: query },
    });

    expect(screen.getByText(/COM-855/)).toBeTruthy();
    expect(screen.queryByText(/COM-0 —/)).toBeNull();
    expect(context.setPage).toHaveBeenCalledWith(0);
    expect(screen.getByText('Showing 1-1 of 1')).toBeTruthy();
  });

  it('respects status and priority filters and clears the search', () => {
    ctx.current = makeCtx({
      backlog: [
        { ...story('COM-855', 'Todo', 'Matching story'), priority: 2 },
        { ...story('COM-8550', 'Done', 'Done story'), priority: 2 },
        { ...story('COM-8551', 'Todo', 'Low priority story'), priority: 3 },
        { ...story('COM-123', 'Todo', 'Other story'), priority: 2 },
      ],
      priorityFilter: 2,
    });
    renderPage();

    fireEvent.change(screen.getByRole('textbox', { name: 'Search tickets' }), {
      target: { value: '855' },
    });
    expect(screen.getByText(/Matching story/)).toBeTruthy();
    expect(screen.queryByText(/Done story|Low priority story|Other story/)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Clear Search tickets' }));
    expect(screen.getByText(/Other story/)).toBeTruthy();
    expect(screen.queryByText(/Done story|Low priority story/)).toBeNull();
  });

  it.each(['list', 'board', 'grouped'] as const)(
    'shows a useful empty state for unmatched searches in %s view',
    (view) => {
      ctx.current = makeCtx({ backlog: [todoStory('COM-855')], view });
      renderPage();
      fireEvent.change(screen.getByRole('textbox', { name: 'Search tickets' }), {
        target: { value: '999' },
      });

      expect(screen.getByText('No stories match the current filter.')).toBeTruthy();
      expect(screen.queryByText(/COM-855/)).toBeNull();
    }
  );
});

describe('BacklogPage action gating', () => {
  it('Pick this now visible for Backlog, Todo, Pending, Ready', () => {
    for (const [index, state] of ['Backlog', 'Todo', 'Pending', 'Ready'].entries()) {
      const identifier = `COM-P${index}`;
      ctx.current = makeCtx({
        backlog: [story(identifier, state, 'Story one')],
        expandedId: identifier,
      });

      renderPage();

      expect(screen.getAllByRole('button', { name: /Pick this now/i }).length).toBeGreaterThan(0);
      cleanup();
    }
  });

  it('Pick this now hidden for Blocked', () => {
    ctx.current = makeCtx({
      backlog: [story('COM-B1', 'Blocked', 'Blocked story')],
      expandedId: 'COM-B1',
    });

    renderPage();

    expect(screen.queryAllByRole('button', { name: /Pick this now/i }).length).toBe(0);
    expect(screen.getAllByRole('button', { name: /Unblock/i }).length).toBeGreaterThan(0);
  });

  it('Mark ready visible for Backlog/Todo/Pending but not Ready or In Progress', () => {
    for (const [index, state] of ['Backlog', 'Todo', 'Pending', 'Ready', 'In Progress'].entries()) {
      const identifier = `COM-R${index}`;
      ctx.current = makeCtx({
        backlog: [story(identifier, state, 'Story one')],
        expandedId: identifier,
      });

      renderPage();

      if (['Backlog', 'Todo', 'Pending'].includes(state)) {
        expect(screen.getAllByRole('button', { name: /Mark ready/i }).length).toBeGreaterThan(0);
      } else {
        expect(screen.queryAllByRole('button', { name: /Mark ready/i }).length).toBe(0);
      }

      cleanup();
    }
  });

  it('Mark pending visible only for Backlog and Todo', () => {
    for (const [index, state] of ['Backlog', 'Todo', 'Pending', 'Ready'].entries()) {
      const identifier = `COM-PD${index}`;
      ctx.current = makeCtx({
        backlog: [story(identifier, state, 'Story one')],
        expandedId: identifier,
      });

      renderPage();

      if (['Backlog', 'Todo'].includes(state)) {
        expect(screen.getAllByRole('button', { name: /Mark pending/i }).length).toBeGreaterThan(0);
      } else {
        expect(screen.queryAllByRole('button', { name: /Mark pending/i }).length).toBe(0);
      }

      cleanup();
    }
  });

  it('Block visible for In Progress and Ready', () => {
    for (const [index, state] of ['In Progress', 'Ready', 'Todo'].entries()) {
      const identifier = `COM-BK${index}`;
      ctx.current = makeCtx({
        backlog: [story(identifier, state, 'Story one')],
        expandedId: identifier,
      });

      renderPage();

      if (['In Progress', 'Ready'].includes(state)) {
        expect(screen.getAllByRole('button', { name: 'Block' }).length).toBeGreaterThan(0);
      } else {
        expect(screen.queryAllByRole('button', { name: 'Block' }).length).toBe(0);
      }

      cleanup();
    }
  });

  it('Unblock visible only for Blocked', () => {
    for (const [index, state] of ['Blocked', 'Todo'].entries()) {
      const identifier = `COM-U${index + 1}`;
      ctx.current = makeCtx({
        backlog: [story(identifier, state, state === 'Blocked' ? 'Blocked story' : 'Todo story')],
        expandedId: identifier,
      });

      renderPage();

      if (state === 'Blocked') {
        expect(screen.getAllByRole('button', { name: /Unblock/i }).length).toBeGreaterThan(0);
      } else {
        expect(screen.queryAllByRole('button', { name: /Unblock/i }).length).toBe(0);
      }

      cleanup();
    }
  });
});

describe('BacklogPage COM-634 transitions', () => {
  it('Mark todo visible for Pending and calls Todo', async () => {
    vi.mocked(transitionStory).mockClear();
    ctx.current = makeCtx({
      backlog: [story('COM-P', 'Pending', 'Pending story')],
      expandedId: 'COM-P',
    });

    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /Mark todo/ }));
    await Promise.resolve();

    expect(transitionStory).toHaveBeenCalledWith('COM-P', 'Todo');
  });

  it('Mark todo hidden for Todo/Backlog/Ready', () => {
    for (const state of ['Todo', 'Backlog', 'Ready']) {
      ctx.current = makeCtx({
        backlog: [story('COM-P', state, `${state} story`)],
        expandedId: 'COM-P',
      });

      renderPage();

      expect(screen.queryByRole('button', { name: /Mark todo/ })).toBeNull();

      cleanup();
    }
  });

  it('Mark ready still visible for Pending (both buttons)', () => {
    ctx.current = makeCtx({
      backlog: [story('COM-P', 'Pending', 'Pending story')],
      expandedId: 'COM-P',
    });

    renderPage();

    expect(screen.getByRole('button', { name: /Mark todo/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Mark ready/ })).toBeTruthy();
  });

  it('Block visible for Ready and clicking calls Blocked', async () => {
    vi.mocked(transitionStory).mockClear();
    ctx.current = makeCtx({
      backlog: [story('COM-B', 'Ready', 'Ready story')],
      expandedId: 'COM-B',
    });

    renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Block' }));
    await Promise.resolve();

    expect(transitionStory).toHaveBeenCalledWith('COM-B', 'Blocked');
  });

  it('Unblock visible for Blocked and restores fallback In Progress', async () => {
    vi.mocked(transitionStory).mockClear();
    ctx.current = makeCtx({
      backlog: [story('COM-U', 'Blocked', 'Blocked story')],
      expandedId: 'COM-U',
    });

    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /Unblock/i }));
    await Promise.resolve();

    expect(transitionStory).toHaveBeenCalledWith('COM-U', 'In Progress');
  });

  it('Block hidden for Todo', () => {
    ctx.current = makeCtx({
      backlog: [story('COM-T', 'Todo', 'Todo story')],
      expandedId: 'COM-T',
    });

    renderPage();

    expect(screen.queryByRole('button', { name: 'Block' })).toBeNull();
  });
});

describe('BacklogPage QA review', () => {
  const acceptanceCriteria = 'Given a draft, verify saved criteria are displayed.';
  const ciLink = 'https://example.com/ci/1';
  const coverageLink = 'https://example.com/coverage/1';
  const findings = 'The saved criteria are not displayed.';
  const submissionToken = 'qa-submission:COM-1:revision-1';

  const legacyDescription = `## 2. Acceptance Criteria\n${acceptanceCriteria}`;

  function renderStory(state: string, specOverrides: Partial<StorySpecs> = {}, description = '') {
    const context = makeCtx({
      backlog: [{ ...story('COM-1', state, 'Reviewable story'), description }],
      expandedId: 'COM-1',
    });
    ctx.current = context;
    vi.mocked(getStorySpecs).mockResolvedValueOnce({ ...emptySpecs, ...specOverrides });
    renderPage();
    return context;
  }

  it('shows the on-demand description for an expanded lean backlog story', async () => {
    ctx.current = makeCtx({
      backlog: [{ ...story('COM-1', 'In Progress', 'Lean backlog story'), description: undefined }],
      expandedId: 'COM-1',
    });
    vi.mocked(getStorySpecs).mockResolvedValueOnce({
      ...emptySpecs,
      qa_story_description: 'Fetched on demand description',
    });

    renderPage();

    expect(await screen.findByText('Fetched on demand description')).toBeTruthy();
    expect(screen.queryByText('No description.')).toBeNull();
  });

  it('blocks submission without acceptance criteria', async () => {
    renderStory('In Progress');
    await screen.findByLabelText('Acceptance criteria');
    const submit = screen.getByRole<HTMLButtonElement>('button', { name: 'Submit for review' });
    expect(submit.disabled).toBe(true);
    expect(submit.title).toBe('Acceptance criteria required before review');
  });

  it('saves edited specs before transitioning and stays expanded while the transition is pending', async () => {
    const saved = deferred<StorySpecs>();
    const transition = deferred<Awaited<ReturnType<typeof transitionStory>>>();
    vi.mocked(setStorySpecs).mockClear().mockReturnValueOnce(saved.promise);
    vi.mocked(transitionStory).mockClear().mockReturnValueOnce(transition.promise);
    const context = renderStory('In Progress', { test_evidence: [ciLink] });
    const input = await screen.findByLabelText('Acceptance criteria');

    expect(screen.queryByRole('button', { name: /^Mark done$/ })).toBeNull();
    fireEvent.change(input, { target: { value: acceptanceCriteria } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit for review' }));
    expect(setStorySpecs).toHaveBeenCalledExactlyOnceWith('COM-1', {
      acceptance_criteria: acceptanceCriteria,
      test_notes: '',
      copilot_prompt: '',
      blocked_by: [],
      test_evidence: [ciLink],
    });
    expect(transitionStory).not.toHaveBeenCalled();

    await act(async () =>
      saved.resolve({ ...emptySpecs, acceptance_criteria: acceptanceCriteria })
    );
    expect(transitionStory).toHaveBeenCalledExactlyOnceWith('COM-1', 'In Review');
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Submitting…' }).disabled).toBe(
      true
    );
    expect(context.setExpandedId).not.toHaveBeenCalled();

    await act(async () => transition.resolve({ identifier: 'COM-1', state: 'In Review' }));
    expect(context.setExpandedId).toHaveBeenCalledWith(null);
    expect(context.refreshBacklog).toHaveBeenCalledTimes(1);
  });

  it.each(['save', 'transition'])(
    'reports %s failure without collapsing the story',
    async (step) => {
      vi.mocked(setStorySpecs).mockClear();
      vi.mocked(transitionStory).mockClear();
      if (step === 'save') {
        vi.mocked(setStorySpecs).mockRejectedValueOnce(new Error('Save failed'));
      } else {
        vi.mocked(setStorySpecs).mockResolvedValueOnce({
          ...emptySpecs,
          acceptance_criteria: acceptanceCriteria,
        });
        vi.mocked(transitionStory).mockRejectedValueOnce(new Error('Transition failed'));
      }
      const context = renderStory('In Progress', {
        acceptance_criteria: acceptanceCriteria,
        qa_verdict: 'fail',
        qa_findings: findings,
        qa_evidence: [ciLink],
      });
      await screen.findByDisplayValue(acceptanceCriteria);
      fireEvent.click(screen.getByRole('button', { name: 'Submit for review' }));

      await waitFor(() => expect(context.setError).toHaveBeenLastCalledWith(true));
      expect(transitionStory).toHaveBeenCalledTimes(step === 'save' ? 0 : 1);
      expect(context.setExpandedId).not.toHaveBeenCalled();
      expect(context.refreshBacklog).not.toHaveBeenCalled();
      expect(
        screen.getByRole<HTMLButtonElement>('button', { name: 'Submit for review' }).disabled
      ).toBe(false);
      const feedback = within(screen.getByRole('region', { name: 'Quality Analyst findings' }));
      expect(feedback.getByText(findings)).toBeTruthy();
      expect(feedback.getByRole('link', { name: ciLink })).toBeTruthy();
    }
  );

  it('lets reviewers return stories without criteria to In Progress instead of showing QA actions', async () => {
    vi.mocked(transitionStory)
      .mockClear()
      .mockResolvedValueOnce({ identifier: 'COM-1', state: 'In Progress' });
    renderStory('In Review');
    const panel = within(screen.getByRole('region', { name: 'Quality Analyst review' }));

    expect((await panel.findByRole('alert')).textContent).toMatch(
      /Acceptance criteria are required/
    );
    expect(panel.queryByRole('button', { name: 'Sign off & mark Done' })).toBeNull();
    expect(panel.queryByRole('button', { name: 'Send back to In Progress' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Pick this now' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Submit for review' })).toBeNull();
    fireEvent.click(panel.getByRole('button', { name: 'Return to In Progress to add criteria' }));
    await waitFor(() => expect(transitionStory).toHaveBeenCalledWith('COM-1', 'In Progress'));
  });

  it('supports legacy criteria and QA verdicts when the submission token is omitted', async () => {
    vi.mocked(qaReview).mockClear();
    renderStory('In Review', {}, legacyDescription);
    const panel = within(screen.getByRole('region', { name: 'Quality Analyst review' }));
    expect(
      await panel.findByRole('heading', { name: 'Acceptance criteria (from story description)' })
    ).toBeTruthy();
    expect(panel.getByText(acceptanceCriteria)).toBeTruthy();
    fireEvent.change(panel.getByLabelText(/QA findings/), { target: { value: findings } });
    fireEvent.change(panel.getByLabelText(/QA evidence links/), { target: { value: ciLink } });
    const signOff = panel.getByRole<HTMLButtonElement>('button', { name: 'Sign off & mark Done' });
    expect(signOff.disabled).toBe(false);
    expect(
      panel.getByRole<HTMLButtonElement>('button', { name: 'Send back to In Progress' }).disabled
    ).toBe(false);
    await act(async () => fireEvent.click(signOff));
    expect(qaReview).toHaveBeenCalledExactlyOnceWith('COM-1', {
      verdict: 'pass',
      findings,
      evidence: [ciLink],
    });
  });

  it('disables both QA verdicts for an explicitly null submission token', async () => {
    vi.mocked(qaReview).mockClear();
    renderStory('In Review', {
      acceptance_criteria: acceptanceCriteria,
      test_evidence: [ciLink],
      qa_submission_token: null,
    });
    const panel = within(screen.getByRole('region', { name: 'Quality Analyst review' }));
    fireEvent.change(await panel.findByLabelText(/QA findings/), { target: { value: findings } });

    for (const name of ['Sign off & mark Done', 'Send back to In Progress']) {
      const button = panel.getByRole<HTMLButtonElement>('button', { name });
      expect(button.disabled).toBe(true);
      fireEvent.click(button);
    }
    expect(qaReview).not.toHaveBeenCalled();
  });

  it('cannot reuse the previous submission token while the next story specs load', async () => {
    vi.mocked(qaReview).mockClear();
    const nextSpecs = deferred<StorySpecs>();
    const context = makeCtx({
      backlog: [
        story('COM-1', 'In Review', 'First submission'),
        story('COM-2', 'In Review', 'Second submission'),
      ],
      expandedId: 'COM-1',
    });
    context.setExpandedId.mockImplementation((id) => {
      ctx.current = { ...context, expandedId: id };
    });
    ctx.current = context;
    vi.mocked(getStorySpecs)
      .mockResolvedValueOnce({
        ...emptySpecs,
        acceptance_criteria: acceptanceCriteria,
        test_evidence: [ciLink],
        qa_submission_token: submissionToken,
      })
      .mockReturnValueOnce(nextSpecs.promise);
    const { rerender } = renderPage();
    const firstPanel = within(screen.getByRole('region', { name: 'Quality Analyst review' }));
    expect(
      (await firstPanel.findByRole<HTMLButtonElement>('button', { name: 'Sign off & mark Done' }))
        .disabled
    ).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: /COM-2.*Second submission/ }));
    rerender(
      <MemoryRouter>
        <BacklogPage />
      </MemoryRouter>
    );
    expect(getStorySpecs).toHaveBeenLastCalledWith('COM-2');
    const nextPanel = within(screen.getByRole('region', { name: 'Quality Analyst review' }));
    expect(nextPanel.queryByRole('button', { name: 'Sign off & mark Done' })).toBeNull();
    expect(nextPanel.queryByRole('button', { name: 'Send back to In Progress' })).toBeNull();
    expect(qaReview).not.toHaveBeenCalled();

    const nextToken = 'qa-submission:COM-2:revision-2';
    await act(async () =>
      nextSpecs.resolve({
        ...emptySpecs,
        identifier: 'COM-2',
        acceptance_criteria: 'Verify the second submission.',
        test_evidence: [coverageLink],
        qa_submission_token: nextToken,
      })
    );
    expect(screen.getByText('Verify the second submission.')).toBeTruthy();
    await act(async () =>
      fireEvent.click(nextPanel.getByRole('button', { name: 'Sign off & mark Done' }))
    );
    expect(qaReview).toHaveBeenCalledExactlyOnceWith('COM-2', {
      verdict: 'pass',
      findings: '',
      evidence: [coverageLink],
      submission_token: nextToken,
    });
  });

  it('allows submitting a story that has only legacy criteria', async () => {
    renderStory('In Progress', {}, legacyDescription);
    await screen.findByLabelText('Acceptance criteria');
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: 'Submit for review' }).disabled
    ).toBe(false);
  });

  it('freezes specs, prefills evidence, and signs off with parsed evidence and trimmed findings', async () => {
    vi.mocked(qaReview).mockClear();
    const context = renderStory('In Review', {
      acceptance_criteria: acceptanceCriteria,
      test_evidence: [ciLink],
      qa_submission_token: submissionToken,
    });
    const panel = within(screen.getByRole('region', { name: 'Quality Analyst review' }));
    const evidence = await panel.findByLabelText<HTMLTextAreaElement>(/QA evidence links/);
    const signOff = panel.getByRole<HTMLButtonElement>('button', { name: 'Sign off & mark Done' });

    expect(screen.getByText(acceptanceCriteria)).toBeTruthy();
    expect(screen.getByRole('link', { name: ciLink }).getAttribute('href')).toBe(ciLink);
    expect(screen.queryByRole('button', { name: 'Save specs' })).toBeNull();
    expect(evidence.value).toBe(ciLink);
    fireEvent.change(evidence, { target: { value: ' , \n ' } });
    expect(signOff.disabled).toBe(true);
    for (const value of [
      'not evidence',
      `${ciLink}, not evidence`,
      'https:example.com',
      'ftp://example.com',
    ]) {
      fireEvent.change(evidence, { target: { value } });
      expect(signOff.disabled).toBe(true);
      expect(panel.getByRole('alert').textContent).toContain(
        'QA evidence links must be absolute http(s) URLs.'
      );
      fireEvent.click(signOff);
      expect(qaReview).not.toHaveBeenCalled();
    }
    fireEvent.change(evidence, {
      target: { value: ` ${ciLink}, ${coverageLink}\n https://example.com/live ` },
    });
    expect(signOff.disabled).toBe(false);
    expect(panel.queryByRole('alert')).toBeNull();
    fireEvent.change(panel.getByLabelText(/QA findings/), { target: { value: '  Verified.  ' } });
    fireEvent.click(signOff);

    expect(qaReview).toHaveBeenCalledWith('COM-1', {
      verdict: 'pass',
      findings: 'Verified.',
      evidence: [ciLink, coverageLink, 'https://example.com/live'],
      submission_token: submissionToken,
    });
    await waitFor(() => expect(context.refreshBacklog).toHaveBeenCalled());
    expect(context.setExpandedId).toHaveBeenCalledWith(null);
  });

  it('requires actionable findings to send a story back and shows previous findings during re-review', async () => {
    vi.mocked(qaReview).mockClear();
    const context = renderStory('In Review', {
      acceptance_criteria: acceptanceCriteria,
      qa_submission_token: submissionToken,
      qa_verdict: 'fail',
      qa_findings: 'Earlier issue.',
    });
    const panel = within(screen.getByRole('region', { name: 'Quality Analyst review' }));
    const input = await panel.findByLabelText(/QA findings/);
    const sendBack = panel.getByRole<HTMLButtonElement>('button', {
      name: 'Send back to In Progress',
    });

    expect(panel.getByText('Previous QA review failed: Earlier issue.')).toBeTruthy();
    expect(sendBack.disabled).toBe(true);
    fireEvent.change(input, { target: { value: `  ${findings}  ` } });
    fireEvent.click(sendBack);

    expect(qaReview).toHaveBeenCalledWith('COM-1', {
      verdict: 'fail',
      findings,
      evidence: [],
      submission_token: submissionToken,
    });
    await waitFor(() => expect(context.refreshBacklog).toHaveBeenCalled());
  });

  it('shows failed review findings and clickable evidence after return to In Progress', async () => {
    renderStory('In Progress', {
      qa_verdict: 'fail',
      qa_findings: findings,
      qa_evidence: [ciLink, 'Coverage output unavailable'],
    });
    const panel = within(await screen.findByRole('region', { name: 'Quality Analyst findings' }));

    expect(panel.getByText('QA failed — returned to In Progress')).toBeTruthy();
    expect(panel.getByText(findings)).toBeTruthy();
    expect(panel.getByRole('link', { name: ciLink }).getAttribute('href')).toBe(ciLink);
    expect(panel.getByText('Coverage output unavailable').tagName).toBe('SPAN');
  });
});

describe('resolveAcceptanceCriteria', () => {
  it.each([
    ['## Acceptance criteria\nLegacy', ' Structured ', 'Structured', 'structured'],
    [
      '## 2. ACCEPTANCE Criteria\r\n- One\r\n- Two\r\n## 3. Notes\r\nExtra',
      '',
      '- One\r\n- Two',
      'legacy',
    ],
    [
      '## Acceptance criteria\n\n- Verify\n### Details\n- More',
      ' ',
      '- Verify\n### Details\n- More',
      'legacy',
    ],
    ['## Acceptance criteria\n## Notes\nNot criteria', '', '', 'none'],
    [null, '', '', 'none'],
  ])('resolves criteria from %j and %j', (description, structured, criteria, source) => {
    expect(resolveAcceptanceCriteria(description, structured)).toEqual({ criteria, source });
  });
});

describe('BacklogPage main story grouping', () => {
  it('shows progress and nests both active and completed children under their main story', async () => {
    vi.mocked(getMainStories).mockResolvedValue([
      {
        identifier: 'MAIN-A',
        title: 'Main A',
        started: true,
        total_children: 2,
        done_children: 1,
        children: [
          { identifier: 'A-1', title: 'Child One', state: 'Done', priority: 1 },
          { identifier: 'A-2', title: 'Child Two', state: 'In Progress', priority: 2 },
        ],
      },
    ]);
    ctx.current = makeCtx({
      view: 'grouped',
      backlog: [
        story('MAIN-A', 'Done', 'Main A'),
        { ...story('A-1', 'Done', 'Child One'), parent: 'MAIN-A', priority: 1 },
        { ...story('A-2', 'In Progress', 'Child Two'), parent: 'MAIN-A', priority: 2 },
        story('COM-SOLO', 'Todo', 'Standalone story'),
      ],
    });

    render(
      <MemoryRouter>
        <BacklogPage />
      </MemoryRouter>
    );

    const heading = await screen.findByRole('heading', { name: /Main A/ });
    const section = heading.closest('section')!;
    expect(screen.getAllByRole('heading', { name: /Main A/ }).length).toBe(1);
    expect(within(section).getByText('Started')).toBeTruthy();
    expect(within(section).getByText('1/2 done')).toBeTruthy();

    const children = within(section).getByRole('list');
    expect(within(children).getAllByText(/Child One/).length).toBeGreaterThan(0);
    expect(within(children).getAllByText(/Child Two/).length).toBeGreaterThan(0);

    const standalone = screen.getByRole('heading', { name: 'Standalone' }).closest('section')!;
    expect(within(standalone).getByText(/Standalone story/)).toBeTruthy();
    expect(within(standalone).queryByText(/Main A|Child One|Child Two/)).toBeNull();
  });

  it('keeps Pick main story disabled until the grouping reload finishes', async () => {
    const groups: MainStoryGroup[] = [
      {
        identifier: 'MAIN-B',
        title: 'Main B',
        started: false,
        total_children: 1,
        done_children: 0,
        children: [{ identifier: 'B-1', title: 'Child B', state: 'Todo', priority: 1 }],
      },
    ];
    const reloading = deferred<MainStoryGroup[]>();
    vi.mocked(getMainStories)
      .mockClear()
      .mockResolvedValueOnce(groups)
      .mockReturnValueOnce(reloading.promise);
    ctx.current = makeCtx({
      view: 'grouped',
      backlogFilter: 'all',
      backlog: [
        story('MAIN-B', 'Backlog', 'Main B'),
        { ...story('B-1', 'Todo', 'Child B'), parent: 'MAIN-B', priority: 1 },
      ],
    });
    vi.mocked(pickMainStory)
      .mockClear()
      .mockResolvedValueOnce({
        identifier: 'MAIN-B',
        branch: 'feat/main-b',
        state: 'Ready',
        children: ['B-1'],
      });

    render(
      <MemoryRouter>
        <BacklogPage />
      </MemoryRouter>
    );

    const heading = await screen.findByRole('heading', { name: /Main B/ });
    const section = heading.closest('section')!;
    const button = screen.getByRole('button', { name: 'Pick main story' });
    expect(within(section).queryByText('Complete')).toBeNull();
    expect(within(section).queryByText('Started')).toBeNull();

    fireEvent.click(button);
    await waitFor(() => expect(getMainStories).toHaveBeenCalledTimes(2));
    const picking = screen.getByRole<HTMLButtonElement>('button', { name: 'Picking…' });
    expect(picking.disabled).toBe(true);
    fireEvent.click(picking);
    expect(pickMainStory).toHaveBeenCalledExactlyOnceWith('MAIN-B');

    await act(async () => reloading.resolve(groups.map((group) => ({ ...group, started: true }))));
    expect(within(section).getByText('Started')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Pick main story|Picking…/ })).toBeNull();
  });

  it('excludes completed groups and standalone stories in Active but shows them in All', async () => {
    vi.mocked(getMainStories).mockResolvedValue([
      {
        identifier: 'MAIN-C',
        title: 'Main C',
        started: true,
        total_children: 2,
        done_children: 2,
        children: [
          { identifier: 'C-1', title: 'Child C1', state: 'Done', priority: 1 },
          { identifier: 'C-2', title: 'Child C2', state: 'Done', priority: 2 },
        ],
      },
    ]);
    const backlog = [
      story('MAIN-C', 'Done', 'Main C'),
      { ...story('C-1', 'Done', 'Child C1'), parent: 'MAIN-C', priority: 1 },
      { ...story('C-2', 'Done', 'Child C2'), parent: 'MAIN-C', priority: 2 },
      story('COM-DONE', 'Done', 'Done standalone'),
      story('COM-CANCELED', 'Canceled', 'Canceled standalone'),
    ];
    ctx.current = makeCtx({ view: 'grouped', backlog });
    const { rerender } = renderPage();
    await flushUpdates();
    expect(screen.queryByRole('heading', { name: /Main C/ })).toBeNull();
    expect(screen.queryByText('Done standalone')).toBeNull();
    expect(screen.queryByText('Canceled standalone')).toBeNull();

    ctx.current = makeCtx({ view: 'grouped', backlog, backlogFilter: 'all' });
    rerender(
      <MemoryRouter>
        <BacklogPage />
      </MemoryRouter>
    );

    await screen.findByRole('heading', { name: /Main C/ });
    expect(screen.getByText('Complete')).toBeTruthy();
    expect(screen.getByText('2/2 done')).toBeTruthy();
    expect(screen.getByText('Done standalone')).toBeTruthy();
    expect(screen.getByText('Canceled standalone')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Pick main story' })).toBeNull();
  });

  it('preserves the last grouping on refresh failure and replaces it on retry', async () => {
    const parent = story('MAIN-R', 'In Progress', 'Main review');
    const child = { ...story('R-1', 'Todo', 'Previous child'), parent: parent.identifier };
    const group = {
      identifier: parent.identifier,
      title: parent.title,
      started: true,
      total_children: 1,
      done_children: 0,
      children: [child],
    };
    const backlogRefresh = deferred<BacklogItem[]>();
    vi.mocked(getBacklog)
      .mockClear()
      .mockResolvedValueOnce([parent, child])
      .mockReturnValueOnce(backlogRefresh.promise)
      .mockResolvedValueOnce([parent, child]);
    vi.mocked(getMainStories)
      .mockResolvedValueOnce([group])
      .mockRejectedValueOnce(new Error('Grouping unavailable'))
      .mockResolvedValueOnce([{ ...group, children: [{ ...child, title: 'Refreshed child' }] }]);
    ctx.current = null;
    render(
      <MemoryRouter>
        <ProductOwnerDataProvider>
          <BacklogPage />
        </ProductOwnerDataProvider>
      </MemoryRouter>
    );
    await screen.findByText(parent.title);
    const details = screen.getByText('Filters').closest('details');
    const groupedTab = screen.getByRole('tab', { name: 'By main story' });
    expect(details?.open).toBe(false);
    expect(groupedTab.closest('details')).toBeNull();
    fireEvent.click(groupedTab);
    await screen.findByRole('heading', { name: /Main review/ });
    expect(screen.getByText('Previous child')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await act(async () => backlogRefresh.resolve([parent, child]));
    expect(getBacklog).toHaveBeenCalledTimes(2);
    const retry = await screen.findByRole('button', { name: 'Retry' });
    expect(screen.getByText('Could not reach the product-owner backend.')).toBeTruthy();
    expect(screen.getByText('Previous child')).toBeTruthy();

    fireEvent.click(retry);
    expect(await screen.findByText('Refreshed child')).toBeTruthy();
    expect(screen.queryByText('Previous child')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
  });
});

describe('BacklogPage grooming gaps', () => {
  it('flags grouped stories and summarizes active attention gaps', () => {
    ctx.current = makeCtx({
      view: 'grouped',
      backlogFilter: 'all',
      backlog: [
        {
          ...story('COM-GAP', 'Todo', 'Story with gaps'),
          priority: null,
          description: 'Investigate and fix the flaky login test',
        },
        {
          ...story('COM-CLEAN', 'Todo', 'Story without gaps'),
          parent: 'COM-GAP',
          priority: 2,
          description: '## 2. Acceptance Criteria: yes',
        },
      ],
    });

    renderPage();

    expect(screen.getAllByText('Missing priority').length).toBe(1);
    expect(screen.getAllByText('Missing acceptance criteria').length).toBe(1);
    expect(screen.getByText(/1 of 2/)).toBeTruthy();
  });

  it('counts a missing epic alone in the grouped attention summary', () => {
    ctx.current = makeCtx({
      view: 'grouped',
      backlog: [{ ...todoStory('COM-1'), description: 'Acceptance Criteria' }],
    });
    renderPage();

    expect(
      screen.getByText(
        '1 of 1 active stories need attention (missing epic, priority or acceptance criteria)'
      )
    ).toBeTruthy();
  });

  it('flags gaps in list view', () => {
    ctx.current = makeCtx({
      view: 'list',
      backlogFilter: 'all',
      backlog: [{ ...todoStory('COM-LIST-GAP'), priority: null, description: '' }],
    });

    renderPage();

    expect(screen.getByText('No epic')).toBeTruthy();
    expect(screen.getByText('Missing priority')).toBeTruthy();
    expect(screen.getByText('Missing acceptance criteria')).toBeTruthy();
  });

  it('shows No epic badge for a parent-less row but not for a parented row', () => {
    ctx.current = makeCtx({
      view: 'list',
      backlogFilter: 'all',
      backlog: [
        {
          ...todoStory('COM-NO-EPIC'),
          title: 'Parentless story',
          parent: null,
          priority: 2,
          description: '## Acceptance Criteria',
        },
        {
          ...todoStory('COM-HAS-EPIC'),
          title: 'Parented story',
          parent: 'COM-1',
          priority: 2,
          description: '## Acceptance Criteria',
        },
      ],
    });
    renderPage();

    expect(screen.getByText('No epic')).toBeTruthy();
    const noEpicRow = screen.getByText('Parentless story').closest('li');
    const parentedRow = screen.getByText('Parented story').closest('li');
    assert(noEpicRow);
    assert(parentedRow);
    expect(within(noEpicRow).getByText('No epic')).toBeTruthy();
    expect(within(parentedRow).queryByText('No epic')).toBeNull();
  });

  it('shows only active stories missing an epic or priority when triage is selected', async () => {
    const complete = { parent: 'COM-1', description: 'Acceptance Criteria' };
    const backlog = [
      { ...story('COM-2', 'Todo', 'Missing epic only'), ...complete, parent: null },
      { ...story('COM-3', 'Ready', 'Missing priority only'), ...complete, priority: null },
      { ...story('COM-4', 'Done', 'Done without an epic'), ...complete, parent: null },
      { ...story('COM-5', 'Todo', 'Complete metadata'), ...complete },
      { ...story('COM-6', 'Todo', 'Missing criteria only'), ...complete, description: '' },
    ];
    ctx.current = makeCtx({ backlog, backlogFilter: 'all' });
    renderPage();

    fireEvent.click(screen.getByText('Filters'));
    const select = screen.getByRole('combobox', { name: 'Needs triage' });
    expect(select.className).toContain('min-h-11');
    expect(select).toBeEnabled();
    await chooseSelectOption(select, 'Needs triage');

    expect(screen.getByText(/Needs triage: Needs triage/)).toBeTruthy();
    for (const { title } of backlog.slice(0, 2)) expect(screen.getByText(title)).toBeTruthy();
    for (const { title } of backlog.slice(2)) expect(screen.queryByText(title)).toBeNull();

    await chooseSelectOption(select, 'All');
    for (const { title } of backlog) expect(screen.getByText(title)).toBeTruthy();
    expect(select).toHaveTextContent(/^All$/);
  });

  it('shows the filtered empty state and restores the list with Clear filters', async () => {
    ctx.current = makeCtx({
      backlog: [
        { ...todoStory('COM-2'), parent: 'COM-1', priority: 2, description: 'Acceptance Criteria' },
      ],
    });
    renderPage();

    fireEvent.click(screen.getByText('Filters'));
    const select = screen.getByRole('combobox', { name: 'Needs triage' });
    await chooseSelectOption(select, 'Needs triage');

    const emptyMessage = 'No stories match the current filter.';
    const note = (await screen.findByText(emptyMessage)).closest<HTMLElement>('[role="status"]');
    assert(note);
    expect(screen.getByText(/Active filters:/).textContent).toContain('Needs triage: On');
    fireEvent.click(within(note).getByRole('button', { name: 'Clear filters' }));

    expect(select).toHaveTextContent(/^All$/);
    expect(screen.queryByText(emptyMessage)).toBeNull();
    expect(screen.getByText('A Todo story')).toBeTruthy();
  });
});

describe('BacklogPage grouped and drag', () => {
  it('toggles list and board stories when their rows are clicked', () => {
    const listContext = makeCtx({
      backlogFilter: 'all',
      backlog: [story('COM-LIST', 'Todo', 'List story')],
    });
    ctx.current = listContext;

    renderPage();

    const listRow = screen.getByText(/List story/).closest('button');
    expect(listRow).toBeTruthy();
    fireEvent.click(listRow!);

    expect(listContext.setExpandedId).toHaveBeenCalled();

    cleanup();

    const boardContext = makeCtx({
      view: 'board',
      backlogFilter: 'all',
      backlog: [story('COM-BOARD', 'Todo', 'Board story')],
    });
    ctx.current = boardContext;

    renderPage();

    const boardRow = screen.getByText(/Board story/).closest('button');
    expect(boardRow).toBeTruthy();
    fireEvent.click(boardRow!);

    expect(boardContext.setExpandedId).toHaveBeenCalled();
  });

  it('toggles a grouped story when its row is clicked', () => {
    const context = makeCtx({
      view: 'grouped',
      backlogFilter: 'all',
      backlog: [story('COM-GROUPED', 'Todo', 'Grouped story')],
    });
    ctx.current = context;

    renderPage();

    const row = screen.getByText(/Grouped story/).closest('button');
    expect(row).toBeTruthy();
    fireEvent.click(row!);

    expect(context.setExpandedId).toHaveBeenCalled();
  });

  it('reorders stories with pointer events', async () => {
    ctx.current = makeCtx({
      backlogFilter: 'all',
      backlog: [
        story('COM-DRAG-1', 'Todo', 'First draggable story'),
        story('COM-DRAG-2', 'Todo', 'Second draggable story'),
      ],
    });

    renderPage();

    const handle = screen.getByRole('button', { name: /Reorder First/ });
    const target = screen.getByText(/Second draggable story/).closest('li');
    expect(target).toBeTruthy();

    fireEvent.pointerDown(handle);
    Object.defineProperty(document, 'elementFromPoint', {
      configurable: true,
      value: () => target,
    });
    fireEvent.pointerMove(handle, { clientX: 0, clientY: 0 });
    fireEvent.pointerUp(handle);
    delete (document as unknown as { elementFromPoint?: unknown }).elementFromPoint;

    await waitFor(() => {
      expect(reorderStory).toHaveBeenCalledWith('COM-DRAG-1', 'COM-DRAG-2');
    });
  });

  it('reorders stories with keyboard events', async () => {
    ctx.current = makeCtx({
      backlogFilter: 'all',
      backlog: [
        story('COM-DRAG-1', 'Todo', 'First draggable story'),
        story('COM-DRAG-2', 'Todo', 'Second draggable story'),
      ],
    });

    renderPage();

    const handle = screen.getByRole('button', { name: /Reorder First/ });
    fireEvent.keyDown(handle, { key: 'ArrowDown' });

    await waitFor(() => {
      expect(reorderStory).toHaveBeenCalledWith('COM-DRAG-1', null);
    });
  });
});

describe('BacklogPage error state', () => {
  it('shows an error note with retry and re-fetches on retry', async () => {
    const refreshBacklog = vi.fn();
    const context = makeCtx({ backlog: [], error: true });
    context.refreshBacklog = refreshBacklog;
    ctx.current = context;

    render(
      <MemoryRouter>
        <BacklogPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Could not reach the product-owner backend.')).toBeTruthy();
    const retry = screen.getByRole('button', { name: 'Retry' });
    expect(retry).toBeTruthy();

    fireEvent.click(retry);
    expect(refreshBacklog).toHaveBeenCalledTimes(1);
  });
});

describe('BacklogPage pickup queue', () => {
  it('renders ranked rows in returned order', async () => {
    const suggestions: NextSuggestion[] = [
      { identifier: 'COM-A', title: 'Title A', priority: 1, epic: null },
      { identifier: 'COM-B', title: 'Title B', priority: 2, epic: null },
      { identifier: 'COM-C', title: 'Title C', priority: 3, epic: null },
    ];
    ctx.current = makeCtx({
      backlog: [
        story('COM-A', 'Todo', 'Title A'),
        story('COM-B', 'Todo', 'Title B'),
        story('COM-C', 'Todo', 'Title C'),
      ],
    });
    vi.mocked(suggestNext).mockResolvedValue({
      recommendation: '',
      backlog: suggestions,
      focus_mapped: true,
    });

    renderPage();

    await waitFor(() => expect(screen.getByText(/#1 next/)).toBeTruthy());
    expect(screen.getAllByText(/Title A/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Title B/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Title C/).length).toBeGreaterThan(0);
    expect(screen.getByText(/#2/)).toBeTruthy();
    expect(screen.getByText(/#3/)).toBeTruthy();
    expect(document.body.textContent!.indexOf('Title A')).toBeLessThan(
      document.body.textContent!.indexOf('Title B')
    );
    expect(document.body.textContent!.indexOf('Title B')).toBeLessThan(
      document.body.textContent!.indexOf('Title C')
    );
  });

  it('renders a rank badge and Pick this button for every active story (no 5-cap)', async () => {
    const suggestions = Array.from({ length: 6 }, (_, index) => ({
      identifier: `COM-${index + 1}`,
      title: `Title ${index + 1}`,
      priority: index + 1,
      epic: null,
    }));
    ctx.current = makeCtx({
      backlog: suggestions.map(({ identifier, title }) => story(identifier, 'Todo', title)),
    });
    vi.mocked(suggestNext).mockResolvedValue({
      recommendation: '',
      backlog: suggestions,
      focus_mapped: true,
    });

    renderPage();

    await waitFor(() => expect(screen.getByText('#1 next')).toBeTruthy());
    expect(screen.getByText('#6')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Pick this$/ }).length).toBe(6);
  });

  const focusOutlineClasses = [
    'focus-visible:outline',
    'focus-visible:outline-2',
    'focus-visible:outline-offset-2',
    'focus-visible:outline-primary',
  ];

  it('gives a ranked top-20 row touch targets and visible focus outlines', async () => {
    const title = 'Title A';
    ctx.current = makeCtx({ backlog: [story('COM-A', 'Todo', title)] });
    vi.mocked(suggestNext).mockResolvedValue({
      recommendation: '',
      backlog: [{ identifier: 'COM-A', title, priority: 1, epic: null }],
      focus_mapped: true,
    });

    renderPage();

    const row = (await screen.findByText('#1 next')).closest('li[data-story-id="COM-A"]');
    assert(row instanceof HTMLLIElement);
    const toggle = within(row).getByRole('button', {
      name: (name) => name.includes(title) && name !== `Reorder ${title}`,
    });
    const reorder = within(row).getByRole('button', { name: `Reorder ${title}` });
    const pick = within(row).getByRole('button', { name: 'Pick this' });

    expect(row.classList).toContain('min-h-11');
    expect([...toggle.classList]).toEqual(
      expect.arrayContaining(['min-h-11', 'rounded', ...focusOutlineClasses])
    );
    expect([...reorder.classList]).toEqual(
      expect.arrayContaining(['h-11', 'w-11', ...focusOutlineClasses])
    );
    expect([...pick.classList]).toEqual(
      expect.arrayContaining(['min-h-11', ...focusOutlineClasses])
    );
  });

  it('allows a long unbroken title to wrap in a top-20 row', async () => {
    const title = 'LongTitleWithoutSpaces'.repeat(12);
    ctx.current = makeCtx({ backlog: [story('COM-A', 'Todo', title)] });
    vi.mocked(suggestNext).mockResolvedValue({
      recommendation: '',
      backlog: [{ identifier: 'COM-A', title, priority: 1, epic: null }],
      focus_mapped: true,
    });

    renderPage();

    const titleSpan = await screen.findByText(title, { selector: 'span' });
    const row = titleSpan.closest('li[data-story-id="COM-A"]');
    assert(row instanceof HTMLLIElement);
    const flexRow = row.querySelector(':scope > div.flex.items-start');
    assert(flexRow);
    const reorder = within(row).getByRole('button', { name: `Reorder ${title}` });

    expect(titleSpan.classList).toContain('break-words');
    expect(titleSpan.closest('p')?.matches('.min-w-0.break-words')).toBe(true);
    expect(titleSpan.closest('button')?.matches('.min-w-0.break-words')).toBe(true);
    expect(reorder.classList).toContain('min-w-0');
    expect(flexRow.classList).toContain('min-w-0');
    for (const child of flexRow.children) {
      expect(child.classList).toContain('min-w-0');
    }
    expect(within(row).getByText('#1 next')).toBeTruthy();
    expect(within(row).getByRole('button', { name: 'Pick this' })).toBeTruthy();

    const classes = [row, ...row.querySelectorAll('[class]')].flatMap((el) => [...el.classList]);
    expect(
      classes.filter((name) => /(?:^|:)(?:(?:min-|max-)?w-\[|whitespace-nowrap$)/.test(name))
    ).toEqual([]);
  });

  it('gives every top-20 row flex child min-w-0 and break-words and no truncation or fixed widths', async () => {
    const title = 'WideTitle'.repeat(30);
    ctx.current = makeCtx({ backlog: [story('COM-A', 'Todo', title)] });
    vi.mocked(suggestNext).mockResolvedValue({
      recommendation: '',
      backlog: [{ identifier: 'COM-A', title, priority: 1, epic: null }],
      focus_mapped: true,
      total_available: 1,
      backlog_truncated: false,
    });

    renderPage();

    const titleSpan = await screen.findByText(title, { selector: 'span' });
    const row = titleSpan.closest('li[data-story-id="COM-A"]') as HTMLElement;
    assert(row);
    const flexRow = row.querySelector(':scope > div.flex.items-start') as HTMLElement;
    assert(flexRow);
    const storyRowFlex = row.querySelector('div.flex.flex-col') as HTMLElement;
    assert(storyRowFlex);

    const flexChildren = [...flexRow.children, ...storyRowFlex.children];
    for (const element of [flexRow, storyRowFlex, ...flexChildren]) {
      expect(element.classList).toContain('min-w-0');
      expect(element.classList).toContain('break-words');
    }

    expect(titleSpan.classList).toContain('break-words');
    expect(titleSpan.closest('p')?.matches('.min-w-0.break-words')).toBe(true);

    const classes = [row, ...row.querySelectorAll('[class]')].flatMap((el) => [...el.classList]);
    const forbidden = /truncate|text-ellipsis|whitespace-nowrap|(?:^|:)(?:min-|max-)?w-\[/;
    expect(classes.filter((name) => forbidden.test(name))).toEqual([]);

    const rank = within(row).getByText('#1 next');
    expect(rank).toBeTruthy();
    expect(rank.parentElement?.classList.contains('truncate')).toBe(false);
  });

  it('Pick this on an Active row invokes pickStory', async () => {
    ctx.current = makeCtx({ backlog: [story('COM-A', 'Todo', 'Title A')] });
    vi.mocked(suggestNext).mockResolvedValue({
      recommendation: '',
      backlog: [{ identifier: 'COM-A', title: 'Title A', priority: 1, epic: null }],
      focus_mapped: true,
    });

    renderPage();

    await waitFor(() => expect(screen.getByText(/Title A/)).toBeTruthy());
    fireEvent.click(screen.getAllByRole('button', { name: /^Pick this$/ })[0]);

    expect(vi.mocked(pickStory)).toHaveBeenCalledWith('COM-A');
  });

  it('shows focus-not-mapped badge when focus_mapped is false', async () => {
    ctx.current = makeCtx({ backlog: [story('COM-A', 'Todo', 'Title A')] });
    vi.mocked(suggestNext).mockResolvedValue({
      recommendation: '',
      backlog: [{ identifier: 'COM-A', title: 'Title A', priority: 1, epic: null }],
      focus_mapped: false,
    });

    renderPage();

    await waitFor(() => expect(screen.getByText(/Focus not mapped/)).toBeTruthy());
    expect(screen.getByText(/set a feature on the active focus/i)).toBeTruthy();
  });

  const captionLayoutClasses = [
    'flex',
    'flex-col',
    'gap-2',
    'sm:flex-row',
    'sm:items-center',
    'sm:justify-between',
  ];

  it('shows the top 20 caption and badge for a truncated pickup snapshot', async () => {
    vi.mocked(suggestNext).mockResolvedValue({
      recommendation: '',
      backlog: Array.from({ length: 20 }, (_, index) => ({
        identifier: `COM-${index + 1}`,
        title: `Title ${index + 1}`,
        priority: 3,
        epic: null,
      })),
      focus_mapped: true,
      total_available: 22,
      backlog_truncated: true,
    });

    renderPage();

    const caption = await screen.findByText('Showing top 20 of 22 prioritised stories.');
    const container = caption.parentElement;
    expect.assert(container);
    expect([...container.classList]).toEqual(expect.arrayContaining(captionLayoutClasses));
    expect(container.classList.contains('flex-row')).toBe(false);
    expect(within(container).getByText('Truncated')).toBeTruthy();
    expect(
      within(container).getByText(
        'The pickup snapshot ranks 20 stories; the remaining 2 follow in priority order.'
      )
    ).toBeTruthy();
  });

  it('renders the top 20 list in a focusable, bounded, bordered region without nested scrollers', async () => {
    const stories = Array.from({ length: 22 }, (_, index) =>
      story(`COM-${index + 1}`, 'Todo', `Title ${index + 1}`)
    );
    ctx.current = makeCtx({ backlog: stories, expandedId: 'COM-1' });
    vi.mocked(suggestNext).mockResolvedValue({
      recommendation: '',
      backlog: stories.slice(0, 20).map(({ identifier, title, priority }) => ({
        identifier,
        title,
        priority,
        epic: null,
        factors: { ready: true },
      })),
      focus_mapped: true,
      total_available: stories.length,
      backlog_truncated: true,
    });

    renderPage();

    const row = (await screen.findByText('#1 next')).closest('li');
    expect.assert(row);
    const list = row.closest('ul');
    expect.assert(list);
    const container = list.parentElement?.closest('.overflow-y-auto');
    expect.assert(container);
    expect(container).toBe(screen.getByRole('region', { name: 'Ranked backlog stories' }));
    expect(container.getAttribute('tabindex')).toBe('0');
    expect([...container.classList]).toEqual(
      expect.arrayContaining([
        'max-h-[60vh]',
        'overflow-y-auto',
        'border',
        'rounded-card',
        ...focusOutlineClasses,
      ])
    );
    expect([...container.classList].some((name) => /(^|:)overflow-x-/.test(name))).toBe(false);
    expect(container.contains(list)).toBe(true);
    expect(container.contains(row)).toBe(true);

    fireEvent.click(await within(row).findByRole('button', { name: 'Why this is next' }));
    expect(within(row).getByText('No description.')).toBeTruthy();
    expect(within(row).getByText(/ready and eligible for pickup/)).toBeTruthy();
    expect(
      [...container.querySelectorAll('[class]')].filter((element) =>
        [...element.classList].some((name) =>
          /(^|:)(overflow-x-|overflow-(?:y-)?(?:auto|scroll)$|max-h-)/.test(name)
        )
      )
    ).toEqual([]);
  });

  it('shows the caption without a Truncated badge when the snapshot is complete', async () => {
    vi.mocked(suggestNext).mockResolvedValue({
      recommendation: '',
      backlog: [{ identifier: 'COM-1', title: 'A Todo story', priority: 3, epic: null }],
      focus_mapped: true,
      total_available: 1,
      backlog_truncated: false,
    });

    renderPage();

    const caption = await screen.findByText('Showing top 1 of 1 prioritised stories.');
    const container = caption.parentElement;
    expect.assert(container);
    expect([...container.classList]).toEqual(expect.arrayContaining(captionLayoutClasses));
    expect(container.classList.contains('flex-row')).toBe(false);
    expect(screen.queryAllByText('Truncated').length).toBe(0);
  });

  it('does not render a rank badge past the top 20', async () => {
    const stories = Array.from({ length: 21 }, (_, index) =>
      story(`COM-${index + 1}`, 'Todo', `Title ${index + 1}`)
    );
    ctx.current = makeCtx({ backlog: stories, page: 2 });
    vi.mocked(suggestNext).mockResolvedValue({
      recommendation: '',
      backlog: stories.map(({ identifier, title }) => ({
        identifier,
        title,
        priority: 3,
        epic: null,
      })),
      focus_mapped: true,
      total_available: 21,
      backlog_truncated: false,
    });

    renderPage();

    await waitFor(() => expect(screen.getByText(/Title 21/)).toBeTruthy());
    expect(screen.queryAllByText('#21').length).toBe(0);
  });
});

describe('BacklogPage state-gating (COM-868)', () => {
  it('Pick this now hidden for Done story', () => {
    ctx.current = makeCtx({
      backlogFilter: 'done',
      backlog: [story('COM-DONE', 'Done', 'Done story')],
      expandedId: 'COM-DONE',
    });
    renderPage();

    expect(screen.queryByRole('button', { name: /Pick this now/i })).toBeNull();
    const button = screen.getByRole('button', { name: 'Delete' }) as HTMLButtonElement;
    expect(button).toBeTruthy();
    expect(button.disabled).toBe(true);
  });

  it('Mark todo shows the retiring in-flight label and calls Todo', async () => {
    vi.mocked(transitionStory).mockClear();
    vi.mocked(transitionStory).mockReturnValue(new Promise(() => {}));
    ctx.current = makeCtx({
      backlog: [story('COM-P', 'Pending', 'Pending story')],
      expandedId: 'COM-P',
    });
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /Mark todo/ }));
    await Promise.resolve();

    expect(transitionStory).toHaveBeenCalledWith('COM-P', 'Todo');
    expect(screen.getByRole('button', { name: 'Picking up…' })).toBeDisabled();
  });

  it('Pick this now shows the Picking… in-flight label', async () => {
    vi.mocked(pickStory).mockClear();
    vi.mocked(pickStory).mockReturnValue(new Promise(() => {}));
    ctx.current = makeCtx({
      backlogFilter: 'todo',
      backlog: [todoStory('COM-1')],
      expandedId: 'COM-1',
    });
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /Pick this now/ }));
    await Promise.resolve();

    expect(screen.getByRole('button', { name: 'Picking…' })).toBeTruthy();
  });
});

describe('BacklogPage COM-962 pick up now', () => {
  function StatefulPickUpPage() {
    const [baseContext] = useState(() => makeCtx());
    const [backlog, setBacklog] = useState(() => [
      story('COM-P', 'Pending', 'Pending story'),
      todoStory('COM-T'),
    ]);
    const [backlogFilter, setBacklogFilter] = useState<BacklogFilter>('active');
    const [expandedId, setExpandedId] = useState<string | null>('COM-P');
    ctx.current = {
      ...baseContext,
      backlog,
      setBacklog,
      backlogFilter,
      setBacklogFilter,
      expandedId,
      setExpandedId,
    };
    return <BacklogPage />;
  }

  function renderPickUpPage() {
    render(
      <MemoryRouter>
        <StatefulPickUpPage />
      </MemoryRouter>
    );
  }

  async function showTodo() {
    const filters = screen.getByText('Filters');
    const details = filters.closest('details');
    if (details && !details.open) {
      fireEvent.click(filters);
    }
    await chooseSelectOption(screen.getByRole('combobox', { name: 'Backlog status' }), 'Todo');
  }

  it('shows the optimistic Todo while saving and announces success', async () => {
    const transition = deferred<Awaited<ReturnType<typeof transitionStory>>>();
    vi.mocked(transitionStory).mockReturnValueOnce(transition.promise);
    renderPickUpPage();

    fireEvent.click(screen.getByRole('button', { name: 'Mark todo' }));
    expect(transitionStory).toHaveBeenCalledExactlyOnceWith('COM-P', 'Todo');
    expect(screen.getByRole('button', { name: 'Picking up…' })).toBeDisabled();
    await showTodo();
    expect(screen.getByText('Pending story')).toBeVisible();

    await act(async () => transition.resolve({ identifier: 'COM-P', state: 'Todo' }));
    expect(screen.getByText('Moved COM-P to Todo.')).toHaveAttribute('role', 'status');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('Pending story')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Picking up…' })).toBeNull();
  });

  it('restores Pending and shows a dismissible error if the transition fails', async () => {
    vi.mocked(transitionStory).mockRejectedValueOnce(new Error('Story transition failed: 500'));
    renderPickUpPage();

    fireEvent.click(screen.getByRole('button', { name: 'Mark todo' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not move this story to Todo. Please try again.'
    );
    expect(screen.getByText('Pending story')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Mark todo' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByRole('alert')).toBeNull();

    await showTodo();
    expect(screen.queryByText('Pending story')).toBeNull();
    expect(screen.getByText('A Todo story')).toBeVisible();
  });
});

describe('moveItemBefore', () => {
  it('moves a middle item before the first item', () => {
    const items = [story('A', 'Todo', 'A'), story('B', 'Todo', 'B'), story('C', 'Todo', 'C')];

    expect(moveItemBefore(items, 'B', 'A').map((item) => item.identifier)).toEqual(['B', 'A', 'C']);
  });

  it('moves an item to the end when before identifier is null', () => {
    const items = [story('A', 'Todo', 'A'), story('B', 'Todo', 'B'), story('C', 'Todo', 'C')];

    expect(moveItemBefore(items, 'A', null).map((item) => item.identifier)).toEqual([
      'B',
      'C',
      'A',
    ]);
  });

  it('leaves items unchanged when source or target is missing or identical', () => {
    const items = [story('A', 'Todo', 'A'), story('B', 'Todo', 'B')];

    expect(moveItemBefore(items, 'A', 'A').map((item) => item.identifier)).toEqual(['A', 'B']);
    expect(moveItemBefore(items, 'missing', 'A').map((item) => item.identifier)).toEqual([
      'A',
      'B',
    ]);
    expect(moveItemBefore(items, 'A', 'missing').map((item) => item.identifier)).toEqual([
      'A',
      'B',
    ]);
  });
});

describe('orderByPickup', () => {
  it('orders the pickup subset by pickup order and appends non-pickup stories in fetched order', () => {
    const stories = [
      story('A', 'Todo', 'A'),
      story('B', 'Todo', 'B'),
      story('C', 'Todo', 'C'),
      story('D', 'Todo', 'D'),
    ];

    expect(orderByPickup(stories, ['C', 'A', 'B']).map((item) => item.identifier)).toEqual([
      'C',
      'A',
      'B',
      'D',
    ]);
  });

  it('returns stories unchanged when the pickup list is empty', () => {
    const stories = [story('A', 'Todo', 'A'), story('B', 'Todo', 'B')];

    expect(orderByPickup(stories, []).map((item) => item.identifier)).toEqual(['A', 'B']);
  });

  it('keeps all stories when none are in the pickup list', () => {
    const stories = [story('A', 'Todo', 'A'), story('B', 'Todo', 'B'), story('C', 'Todo', 'C')];

    expect(orderByPickup(stories, ['X', 'Y']).map((item) => item.identifier)).toEqual([
      'A',
      'B',
      'C',
    ]);
  });

  it('never drops a story (count invariance)', () => {
    const stories = [
      story('A', 'Todo', 'A'),
      story('B', 'Todo', 'B'),
      story('C', 'Todo', 'C'),
      story('D', 'Todo', 'D'),
      story('E', 'Todo', 'E'),
    ];

    expect(orderByPickup(stories, ['D', 'B'])).toHaveLength(5);
  });
});

describe('BacklogPage responsive classes', () => {
  it('uses responsive columns for the board view', () => {
    ctx.current = makeCtx({
      backlog: [story('COM-1', 'Todo', 'A Todo story')],
      view: 'board',
    });

    const { container } = render(
      <MemoryRouter>
        <BacklogPage />
      </MemoryRouter>
    );

    expect(
      container.querySelector('[class~="lg:grid-cols-2"][class~="xl:grid-cols-4"]')
    ).toBeTruthy();
  });

  it('gives the filter summary a touch-friendly target', () => {
    ctx.current = makeCtx({ view: 'board' });

    render(
      <MemoryRouter>
        <BacklogPage />
      </MemoryRouter>
    );

    const summary = screen.getByText('Filters').closest('summary');
    expect(summary).toBeTruthy();
    expect(summary?.getAttribute('class')).toContain('min-h-11');
  });

  it('makes expanded story actions full-width on mobile', () => {
    ctx.current = makeCtx({
      backlog: [story('COM-1', 'Todo', 'A Todo story')],
      expandedId: 'COM-1',
    });

    render(
      <MemoryRouter>
        <BacklogPage />
      </MemoryRouter>
    );

    const action = screen.getByRole('button', { name: /Pick this now/ });
    expect(action.className).toContain('sm:w-auto');
  });
});

describe('BacklogPage active pickup ordering', () => {
  it('orders the active list by pickup order, appending non-pickup stories in fetched order', async () => {
    vi.mocked(suggestNext).mockClear();
    vi.mocked(suggestNext).mockResolvedValue({
      recommendation: '',
      backlog: [
        { identifier: 'COM-C', title: 'Title C', priority: 1, epic: null },
        { identifier: 'COM-A', title: 'Title A', priority: 2, epic: null },
      ],
      focus_mapped: true,
    });
    ctx.current = makeCtx({
      backlog: [
        story('COM-A', 'Todo', 'Title A'),
        story('COM-B', 'Todo', 'Title B'),
        story('COM-C', 'Todo', 'Title C'),
        story('COM-X', 'Blocked', 'Title X'),
      ],
    });

    renderPage();

    await waitFor(() => {
      const ids = Array.from(document.querySelectorAll('[data-story-id]')).map((el) =>
        el.getAttribute('data-story-id')
      );
      expect(ids).toEqual(['COM-C', 'COM-A', 'COM-B', 'COM-X']);
    });
  });

  it('falls back to raw backlog order when suggest-next fails', async () => {
    vi.mocked(suggestNext).mockClear();
    vi.mocked(suggestNext).mockRejectedValue(new Error('boom'));
    ctx.current = makeCtx({
      backlog: [story('COM-A', 'Todo', 'Title A'), story('COM-B', 'Todo', 'Title B')],
    });

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Title A')).toBeTruthy();
      expect(screen.getByText('Title B')).toBeTruthy();
    });
    expect(
      Array.from(document.querySelectorAll('[data-story-id]')).map((el) =>
        el.getAttribute('data-story-id')
      )
    ).toEqual(['COM-A', 'COM-B']);
  });

  it('re-fetches the pickup order on manual Refresh', async () => {
    vi.mocked(suggestNext).mockClear();
    vi.mocked(suggestNext).mockResolvedValue({
      recommendation: '',
      backlog: [],
      focus_mapped: true,
    });

    renderPage();

    await waitFor(() => expect(vi.mocked(suggestNext)).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: /Refresh/ }));
    await waitFor(() => expect(vi.mocked(suggestNext)).toHaveBeenCalledTimes(2));
  });

  it('keeps the active list visible when a refresh fails', async () => {
    vi.mocked(suggestNext).mockReset();
    vi.mocked(suggestNext)
      .mockResolvedValueOnce({
        recommendation: '',
        backlog: [{ identifier: 'COM-A', title: 'Title A', priority: 1, epic: null }],
        focus_mapped: true,
      })
      .mockRejectedValueOnce(new Error('boom'));
    ctx.current = makeCtx({ backlog: [story('COM-A', 'Todo', 'Title A')] });

    renderPage();
    await waitFor(() => expect(screen.getAllByText('Title A').length).toBeGreaterThan(0));
    await waitFor(() => expect(vi.mocked(suggestNext)).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole('button', { name: /Refresh/ }));
    await waitFor(() => expect(vi.mocked(suggestNext)).toHaveBeenCalledTimes(2));
    expect(screen.getAllByText('Title A').length).toBeGreaterThan(0);
    expect(screen.queryByText('Loading')).toBeNull();
  });

  it('removes a picked/completed story from Up next after the poll interval', async () => {
    vi.useFakeTimers();
    ctx.current = makeCtx({
      backlog: [story('COM-A', 'Todo', 'Title A'), story('COM-B', 'Todo', 'Title B')],
    });
    vi.mocked(suggestNext)
      .mockReset()
      .mockResolvedValueOnce({
        recommendation: '',
        backlog: [
          { identifier: 'COM-A', title: 'Title A', priority: 1, epic: null },
          { identifier: 'COM-B', title: 'Title B', priority: 2, epic: null },
        ],
        focus_mapped: true,
      })
      .mockResolvedValueOnce({
        recommendation: '',
        backlog: [{ identifier: 'COM-B', title: 'Title B', priority: 2, epic: null }],
        focus_mapped: true,
      });

    try {
      renderPage();
      await flushUpdates();
      expect(screen.getByText('#1 next')).toBeTruthy();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(60_000);
      });

      expect(screen.getByText('#1 next').closest('li')?.textContent).toContain('Title B');
      expect(suggestNext).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('re-fetches Up next when the tab becomes visible and pauses while hidden', async () => {
    vi.useFakeTimers();
    ctx.current = makeCtx({
      backlog: [story('COM-A', 'Todo', 'Title A'), story('COM-B', 'Todo', 'Title B')],
    });
    vi.mocked(suggestNext)
      .mockReset()
      .mockResolvedValueOnce({
        recommendation: '',
        backlog: [{ identifier: 'COM-A', title: 'Title A', priority: 1, epic: null }],
        focus_mapped: true,
      })
      .mockResolvedValueOnce({
        recommendation: '',
        backlog: [{ identifier: 'COM-B', title: 'Title B', priority: 2, epic: null }],
        focus_mapped: true,
      });

    try {
      renderPage();
      await flushUpdates();
      expect(screen.getByText('#1 next')).toBeTruthy();

      act(() => {
        setVisibility('hidden');
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(120_000);
      });
      expect(suggestNext).toHaveBeenCalledTimes(1);
      expect(screen.getByText('#1 next').closest('li')?.textContent).toContain('Title A');

      act(() => {
        setVisibility('visible');
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await flushUpdates();
      expect(suggestNext).toHaveBeenCalledTimes(2);
      expect(screen.getByText('#1 next').closest('li')?.textContent).toContain('Title B');
    } finally {
      vi.useRealTimers();
    }
  });
});

it('requires and saves acceptance criteria during manual intake', async () => {
  const context = makeCtx();
  ctx.current = context;
  renderPage();
  fireEvent.click(screen.getByRole('button', { name: 'New story' }));
  fireEvent.change(screen.getByPlaceholderText('Story title'), { target: { value: 'New story' } });
  const add = screen.getByRole<HTMLButtonElement>('button', { name: 'Add story' });
  expect(add.disabled).toBe(true);

  const criteria = screen.getByLabelText(/Acceptance criteria \(required\)/);
  fireEvent.change(criteria, { target: { value: '  Given a saved story, check the criteria.  ' } });
  fireEvent.click(add);

  expect(createStoryIntake).toHaveBeenCalledWith(
    expect.objectContaining({
      title: 'New story',
      acceptanceCriteria: 'Given a saved story, check the criteria.',
    })
  );
  await waitFor(() => expect(context.refreshBacklog).toHaveBeenCalled());
  fireEvent.click(screen.getByRole('button', { name: 'New story' }));
  expect(screen.getByLabelText<HTMLTextAreaElement>(/Acceptance criteria \(required\)/).value).toBe(
    ''
  );
});

describe('BacklogPage duplicate suggestions', () => {
  it('surfaces possible duplicates while typing a title', async () => {
    vi.mocked(checkDuplicateStories).mockResolvedValue([
      {
        identifier: 'COM-1',
        title: 'Add scope update API endpoints',
        state: 'Backlog',
        priority: 3,
        url: 'https://linear.app/completeautomate/issue/COM-1',
        score: 0.9,
        similarity: 0.9,
        reason: 'Title similarity',
      },
    ]);

    render(
      <MemoryRouter>
        <BacklogPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /New story/ }));
    fireEvent.change(screen.getByPlaceholderText('Story title'), {
      target: { value: 'Add scope update API' },
    });

    await waitFor(() => {
      expect(checkDuplicateStories).toHaveBeenCalledWith('Add scope update API', '');
    });
    await screen.findByRole('link', { name: 'COM-1' });
    expect(screen.getByText(/Possible duplicates/)).toBeTruthy();
  });

  it('does not call the client for a short title', async () => {
    vi.mocked(checkDuplicateStories).mockResolvedValue([]);

    render(
      <MemoryRouter>
        <BacklogPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /New story/ }));
    fireEvent.change(screen.getByPlaceholderText('Story title'), {
      target: { value: 'Fx' },
    });

    // allow the debounce window to elapse
    await new Promise((resolve) => setTimeout(resolve, 450));
    expect(checkDuplicateStories).not.toHaveBeenCalled();
    expect(screen.queryByText(/Possible duplicates/)).toBeNull();
  });

  it('dismisses the suggestions panel', async () => {
    vi.mocked(checkDuplicateStories).mockResolvedValue([
      {
        identifier: 'COM-2',
        title: 'Add dark mode toggle',
        state: 'Todo',
        priority: 3,
        url: 'https://linear.app/completeautomate/issue/COM-2',
        score: 0.6,
        similarity: 0.6,
        reason: 'Title similarity',
      },
    ]);

    render(
      <MemoryRouter>
        <BacklogPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /New story/ }));
    fireEvent.change(screen.getByPlaceholderText('Story title'), {
      target: { value: 'Add dark mode' },
    });

    await screen.findByText('COM-2');
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByText('COM-2')).toBeNull();
  });
});

describe('BacklogPage empty states', () => {
  it('shows loading instead of the empty state while the backlog loads', () => {
    ctx.current = makeCtx({ backlog: [], loadingBacklog: true });
    renderPage();

    expect(screen.getByText('Loading')).toBeTruthy();
    expect(screen.queryByText('No stories yet')).toBeNull();
    expect(screen.queryByText('No stories match the current filter.')).toBeNull();
  });

  it('shows the filtered empty state and clears the filters', () => {
    const context = makeCtx({
      backlogFilter: 'todo',
      backlog: [story('COM-1', 'Backlog', 'A Backlog story')],
    });
    ctx.current = context;
    renderPage();

    expect(screen.getByText('No stories match the current filter.')).toBeTruthy();
    fireEvent.change(screen.getByRole('textbox', { name: 'Search tickets' }), {
      target: { value: '999' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));

    expect(context.setBacklogFilter).toHaveBeenCalledWith('active');
    expect(context.setPriorityFilter).toHaveBeenCalledWith('all');
    expect(screen.queryByRole('button', { name: 'Clear Search tickets' })).toBeNull();
  });

  it('shows backlog actions when there are no stories yet', () => {
    ctx.current = makeCtx({ backlog: [] });
    renderPage();

    expect(screen.getByText('No stories yet')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Run grooming pass' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Open story generator' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'View in-progress stories' })).toBeTruthy();
  });

  it('switches to in-progress stories and resets the page from the empty state', () => {
    const context = makeCtx({ backlog: [] });
    ctx.current = context;
    renderPage();

    screen.getByRole('button', { name: 'View in-progress stories' }).click();

    expect(context.setBacklogFilter).toHaveBeenCalledWith('inprogress');
    expect(context.setPage).toHaveBeenCalledWith(0);
  });

  it('navigates to readiness and story creation from the empty backlog', () => {
    ctx.current = makeCtx({ backlog: [] });
    const router = (
      <MemoryRouter initialEntries={['/stories/backlog']}>
        <Routes>
          <Route path="/stories/backlog" element={<BacklogPage />} />
          <Route path="/stories/readiness" element={<div>Readiness page</div>} />
          <Route path="/stories/create" element={<div>Create page</div>} />
        </Routes>
      </MemoryRouter>
    );

    const { unmount } = render(router);
    fireEvent.click(screen.getByRole('button', { name: 'Run grooming pass' }));
    expect(screen.getByText('Readiness page')).toBeTruthy();
    unmount();

    render(router);
    fireEvent.click(screen.getByRole('button', { name: 'Open story generator' }));
    expect(screen.getByText('Create page')).toBeTruthy();
  });
});

describe('why this story is next', () => {
  it('shows a collapsed "why this is next" disclosure for a ranked story with factors, and expands on click', async () => {
    ctx.current = makeCtx({ backlog: [story('COM-A', 'Todo', 'Title A')] });
    vi.mocked(suggestNext).mockResolvedValue({
      recommendation: '',
      backlog: [
        {
          identifier: 'COM-A',
          title: 'Title A',
          priority: 1,
          epic: null,
          factors: {
            ready: true,
            ux: true,
            focus_match: false,
            started_main_story: false,
            profile: 'admin',
            allocation_weight: 50,
            age_days: 3,
          },
        },
      ],
      focus_mapped: true,
    });

    renderPage();

    const toggle = await screen.findByRole('button', { name: /Why this is next/i });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(toggle);

    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText(/UX story — prioritised ahead of feature stories/)).toBeTruthy();
    expect(screen.getByText(/Admin \(50%\)/)).toBeTruthy();
    expect(screen.getByText(/3 days in backlog/)).toBeTruthy();
  });

  it('does not render the "why this is next" disclosure when the story has no ranking factors', async () => {
    ctx.current = makeCtx({ backlog: [story('COM-A', 'Todo', 'Title A')] });
    vi.mocked(suggestNext).mockResolvedValue({
      recommendation: '',
      backlog: [{ identifier: 'COM-A', title: 'Title A', priority: 1, epic: null }],
      focus_mapped: true,
    });

    renderPage();

    await waitFor(() => expect(screen.getByText(/Title A/)).toBeTruthy());
    expect(screen.queryByRole('button', { name: /Why this is next/i })).toBeNull();
  });
});

describe('BacklogPage states and top-20 rows (COM-1734)', () => {
  it('renders shared EmptyNote with create or import guidance for an unfiltered empty backlog', async () => {
    ctx.current = makeCtx({ backlog: [] });
    renderPage();
    await flushUpdates();

    const note = screen
      .getByRole('heading', { level: 3, name: 'No stories yet' })
      .closest<HTMLElement>('.border-dashed');
    assert(note);
    expect(
      within(note).getByText(/Create or import a story with the story generator/)
    ).toBeTruthy();
    expect(within(note).getByRole('button', { name: 'Run grooming pass' })).toBeTruthy();
    expect(within(note).getByRole('button', { name: 'Open story generator' })).toBeTruthy();
    expect(within(note).getByRole('button', { name: 'View in-progress stories' })).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByText('Loading')).toBeNull();
  });

  it('renders Skeleton in the loading state', async () => {
    ctx.current = makeCtx({ backlog: [], loadingBacklog: true });
    renderPage();
    await flushUpdates();

    const busy = document.querySelector('[aria-busy="true"]');
    expect(busy).not.toBeNull();
    expect(busy?.classList.contains('space-y-2')).toBe(true);
    expect(busy?.querySelectorAll('.animate-pulse')).toHaveLength(6);
    const loading = screen.getByText('Loading');
    expect(loading.classList.contains('sr-only')).toBe(true);
    expect(busy?.contains(loading)).toBe(true);
    expect(screen.queryByText('No stories yet')).toBeNull();
  });

  it.each([
    { backlogFilter: 'active', error: true },
    { backlogFilter: 'todo', error: true },
    { backlogFilter: 'active', error: false },
  ] as const)(
    'renders ErrorNote instead of EmptyNote with filter $backlogFilter and backlog error $error',
    async ({ backlogFilter, error }) => {
      if (!error)
        vi.mocked(getMainStories).mockRejectedValueOnce(new Error('Grouping unavailable'));
      const context = makeCtx({ backlog: [], backlogFilter, error });
      ctx.current = context;
      renderPage();
      await flushUpdates();

      const alert = screen.getByRole('alert');
      expect(alert.textContent).toContain('Could not reach the product-owner backend.');
      const retry = within(alert).getByRole('button', { name: 'Retry' });
      expect(retry).toBeTruthy();
      fireEvent.click(retry);
      expect(context.refreshBacklog).toHaveBeenCalledTimes(1);
      expect(screen.queryByText('Loading')).toBeNull();
      expect(screen.queryByText('No stories yet')).toBeNull();
      expect(screen.queryByText('No stories match the current filter.')).toBeNull();
      expect(screen.queryByRole('button', { name: 'Clear filters' })).toBeNull();
    }
  );

  it('keeps existing backlog rows visible in the error state', async () => {
    ctx.current = makeCtx({ backlog: [story('COM-1', 'Todo', 'Existing story')], error: true });
    renderPage();
    await flushUpdates();

    expect(screen.getByRole('alert').textContent).toContain(
      'Could not reach the product-owner backend.'
    );
    expect(screen.getByText('Existing story')).toBeTruthy();
  });

  it('renders the top 20 ranked rows with their titles, rank badges and pick actions', async () => {
    const suggestions = Array.from({ length: 20 }, (_, index) => ({
      identifier: `COM-${index + 1}`,
      title: `Title ${index + 1}`,
      priority: 3,
      epic: null,
    }));
    const stories = suggestions
      .map(({ identifier, title }) => story(identifier, 'Todo', title))
      .reverse();
    ctx.current = makeCtx({ backlog: stories, backlogFilter: 'active', page: 0 });
    vi.mocked(suggestNext).mockResolvedValue({
      recommendation: '',
      backlog: suggestions,
      focus_mapped: true,
      total_available: 20,
      backlog_truncated: false,
    });

    const { rerender } = renderPage();
    expect(await screen.findByText('Showing top 20 of 20 prioritised stories.')).toBeTruthy();
    expect(await screen.findByText('#1 next')).toBeTruthy();

    const expectRows = (firstRank: number) => {
      const rows = screen.getAllByRole('listitem');
      expect(rows).toHaveLength(10);
      rows.forEach((row, index) => {
        const rank = firstRank + index;
        const content = within(row);
        expect(content.getByText(`Title ${rank}`)).toBeTruthy();
        expect(content.getByText(rank === 1 ? '#1 next' : `#${rank}`)).toBeTruthy();
        expect(content.getByRole('button', { name: 'Pick this' })).toBeTruthy();
      });
    };

    expectRows(1);
    expect(screen.queryByText('Title 11')).toBeNull();

    ctx.current = makeCtx({ backlog: stories, backlogFilter: 'active', page: 1 });
    rerender(
      <MemoryRouter>
        <BacklogPage />
      </MemoryRouter>
    );

    await waitFor(() => expectRows(11));
    expect(screen.queryByText('#21')).toBeNull();
  });
});

describe('BacklogPage status deep link', () => {
  it('initialises the status filter from ?status= and falls back to active for unknown values', async () => {
    const context = makeCtx({ backlog: [todoStory('COM-1')] });
    ctx.current = context;
    const { unmount } = render(
      <MemoryRouter initialEntries={['/stories/backlog?status=inreview']}>
        <BacklogPage />
      </MemoryRouter>
    );

    await waitFor(() => expect(context.setBacklogFilter).toHaveBeenCalledWith('inreview'));
    unmount();

    const fallback = makeCtx({ backlog: [todoStory('COM-1')] });
    ctx.current = fallback;
    render(
      <MemoryRouter initialEntries={['/stories/backlog?status=not-a-filter']}>
        <BacklogPage />
      </MemoryRouter>
    );
    await waitFor(() => expect(fallback.setBacklogFilter).toHaveBeenCalledWith('active'));
  });

  it('selects the Active status chip when navigating to ?status=active', async () => {
    const context = makeCtx({ backlogFilter: 'todo', backlog: [todoStory('COM-1')] });
    ctx.current = context;
    const { rerender } = render(
      <MemoryRouter initialEntries={['/stories/backlog?status=active']}>
        <BacklogPage />
      </MemoryRouter>
    );

    await waitFor(() => expect(context.setBacklogFilter).toHaveBeenCalledWith('active'));

    context.backlogFilter = 'active';
    rerender(
      <MemoryRouter initialEntries={['/stories/backlog?status=active']}>
        <BacklogPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByText('Filters'));
    expect(screen.getByRole('combobox', { name: 'Backlog status' })).toHaveTextContent(/^Active$/);
    expect(screen.getByText(/Status: Active/)).toBeTruthy();
  });

  it('falls back to the Active chip for an invalid ?status= value', async () => {
    const context = makeCtx({ backlogFilter: 'done', backlog: [todoStory('COM-1')] });
    ctx.current = context;
    const { rerender } = render(
      <MemoryRouter initialEntries={['/stories/backlog?status=not-a-real-filter']}>
        <BacklogPage />
      </MemoryRouter>
    );

    await waitFor(() => expect(context.setBacklogFilter).toHaveBeenCalledWith('active'));

    context.backlogFilter = 'active';
    rerender(
      <MemoryRouter initialEntries={['/stories/backlog?status=not-a-real-filter']}>
        <BacklogPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByText('Filters'));
    expect(screen.getByRole('combobox', { name: 'Backlog status' })).toHaveTextContent(/^Active$/);
    expect(screen.getByText(/Status: Active/)).toBeTruthy();
  });
});

describe('BacklogPage story dependency and readiness indicators (COM-637)', () => {
  const dependencyGroup = (identifier: string) =>
    within(screen.getByRole('group', { name: `Dependency readiness for ${identifier}` }));

  it('shows Ready for an unblocked story and Blocked plus cross-epic links for blocked stories', () => {
    ctx.current = makeCtx({
      backlogFilter: 'all',
      backlog: [
        { ...story('COM-234', 'Todo', 'Shared foundation'), parent: 'EPIC-A' },
        { ...story('COM-127', 'Todo', 'First dependent'), parent: 'EPIC-B' },
        { ...story('COM-128', 'Todo', 'Second dependent'), parent: 'EPIC-B' },
        { ...story('COM-129', 'Todo', 'Third dependent'), parent: 'EPIC-C' },
        { ...story('COM-999', 'Todo', 'Independent story'), parent: 'EPIC-B' },
      ],
      dependencyMaps: {
        blockedBy: new Map([
          ['COM-127', ['COM-234']],
          ['COM-128', ['COM-234']],
          ['COM-129', ['COM-234']],
        ]),
        blocks: new Map([['COM-234', ['COM-127', 'COM-128', 'COM-129']]]),
      },
    });
    renderPage();

    const parent = dependencyGroup('COM-234');
    expect(parent.getByText('Ready')).toBeTruthy();
    expect(parent.getByText('Blocks COM-127, COM-128, COM-129')).toBeTruthy();
    expect(parent.getByText('Cross-epic blocks: COM-127, COM-128, COM-129')).toBeTruthy();

    const dependent = dependencyGroup('COM-127');
    expect(dependent.getByText('Blocked')).toBeTruthy();
    expect(dependent.getByText('Blocked by COM-234')).toBeTruthy();
    expect(dependent.getByText('Cross-epic: COM-234')).toBeTruthy();

    expect(dependencyGroup('COM-999').getByText('Ready')).toBeTruthy();
    expect(
      screen.queryByRole('group', { name: 'Dependency readiness for COM-127' })?.textContent
    ).not.toContain('COM-999');
  });

  it('shows Ready when all blockers are done', () => {
    ctx.current = makeCtx({
      backlogFilter: 'all',
      backlog: [
        { ...story('COM-234', 'Done', 'Finished foundation'), parent: 'EPIC-A' },
        { ...story('COM-127', 'Todo', 'Unblocked dependent'), parent: 'EPIC-B' },
      ],
      dependencyMaps: {
        blockedBy: new Map([['COM-127', ['COM-234']]]),
        blocks: new Map([['COM-234', ['COM-127']]]),
      },
    });
    renderPage();

    const dependent = dependencyGroup('COM-127');
    expect(dependent.getByText('Ready')).toBeTruthy();
    expect(dependent.getByText('Blocked by COM-234')).toBeTruthy();
    expect(dependent.queryByText('Blocked')).toBeNull();
  });

  it('hides dependency readiness until dependencies have loaded', () => {
    ctx.current = makeCtx({
      backlogFilter: 'all',
      backlog: [{ ...story('COM-1', 'Todo', 'Pending dependency load'), parent: 'EPIC-A' }],
      dependenciesLoaded: false,
    });
    renderPage();

    expect(screen.queryByRole('group', { name: 'Dependency readiness for COM-1' })).toBeNull();
  });
});

describe('BacklogPage story aging indicator (COM-1132)', () => {
  const nowMs = Date.now();
  const daysAgo = (days: number) => new Date(nowMs - days * 86_400_000).toISOString();

  async function rowFor(title: string) {
    const row = (await screen.findByText(title)).closest('li');
    assert(row);
    return within(row);
  }

  it('shows ages and warns only for aging active stories with known dates', async () => {
    ctx.current = makeCtx({
      backlogFilter: 'all',
      backlog: [
        { ...story('COM-FRESH', 'Backlog', 'Fresh story'), created_at: daysAgo(3) },
        { ...story('COM-STUCK', 'Backlog', 'Stuck story'), created_at: daysAgo(21) },
        { ...story('COM-DONE', 'Done', 'Done story'), completed_at: daysAgo(20) },
        story('COM-NODATE', 'Backlog', 'No date story'),
      ],
    });
    renderPage();

    const fresh = await rowFor('Fresh story');
    expect(fresh.getByText('3d in Backlog')).toBeTruthy();
    expect(fresh.queryByText(/^Stuck \d+d$/)).toBeNull();

    const stuck = await rowFor('Stuck story');
    expect(stuck.getByText('21d in Backlog')).toBeTruthy();
    expect(stuck.getByText('Stuck 21d').classList.contains('text-warning')).toBe(true);
    expect(
      stuck
        .getByText('Stuck in Backlog for 21 days (threshold 14 days)')
        .classList.contains('sr-only')
    ).toBe(true);

    const done = await rowFor('Done story');
    expect(done.getByText('20d in Done')).toBeTruthy();
    expect(done.queryByText(/^Stuck \d+d$/)).toBeNull();

    const noDate = await rowFor('No date story');
    expect(noDate.getByText('—', { selector: 'span' }).getAttribute('title')).toBe(
      'Age unavailable'
    );
    expect(noDate.queryByText(/^Stuck \d+d$/)).toBeNull();
  });

  it('starts showing a warning at 14 days', async () => {
    ctx.current = makeCtx({
      backlogFilter: 'all',
      backlog: [
        { ...story('COM-BELOW', 'Backlog', 'Below threshold story'), created_at: daysAgo(13) },
        { ...story('COM-AT', 'Backlog', 'At threshold story'), created_at: daysAgo(14) },
      ],
    });
    renderPage();

    const below = await rowFor('Below threshold story');
    expect(below.getByText('13d in Backlog')).toBeTruthy();
    expect(below.queryByText(/^Stuck \d+d$/)).toBeNull();

    const at = await rowFor('At threshold story');
    expect(at.getByText('14d in Backlog')).toBeTruthy();
    expect(at.getByText('Stuck 14d')).toBeTruthy();
  });
});

describe('BacklogPage bulk story actions', () => {
  const epic = story('COM-10', 'Todo', 'Epic target');
  const first = story('COM-1', 'Todo', 'First story');
  const second = { ...story('COM-2', 'Todo', 'Second story'), parent: 'COM-10' };
  const doneStory = story('COM-3', 'Done', 'Completed story');

  it('selects multiple stories and applies a bulk priority in one action', async () => {
    const context = makeCtx({ backlog: [epic, first, second, doneStory], backlogFilter: 'all' });
    ctx.current = context;
    vi.mocked(bulkUpdatePriority).mockResolvedValue({
      updated: [
        { identifier: 'COM-1', priority: 2, error: null },
        { identifier: 'COM-2', priority: 2, error: null },
      ],
      failed: [],
      priority: 2,
      actor: 'admin',
    });
    renderPage();

    const firstBox = screen.getByRole('checkbox', { name: 'Select COM-1' });
    const secondBox = screen.getByRole('checkbox', { name: 'Select COM-2' });
    const doneBox = screen.getByRole('checkbox', { name: 'Select COM-3' });
    expect(doneBox).toBeDisabled();

    fireEvent.click(firstBox);
    fireEvent.click(secondBox);
    expect(screen.getByText('2 selected')).toBeTruthy();
    const bulkRegion = screen.getByRole('region', { name: 'Bulk story actions' });
    expect(within(bulkRegion).getByRole('button', { name: 'Apply priority' })).toBeDisabled();

    await chooseSelectOption(
      within(bulkRegion).getByRole('combobox', { name: 'Bulk priority' }),
      'High'
    );
    fireEvent.click(within(bulkRegion).getByRole('button', { name: 'Apply priority' }));

    await waitFor(() => {
      expect(bulkUpdatePriority).toHaveBeenCalledWith(['COM-1', 'COM-2'], 2);
    });
    expect(await screen.findByText(/Updated 2 of 2 stories: priority set to High/)).toBeTruthy();
    await waitFor(() => {
      expect(context.refreshBacklog).toHaveBeenCalled();
    });
    expect(firstBox).not.toBeChecked();
    expect(secondBox).not.toBeChecked();
    expect(screen.queryByText('2 selected')).toBeNull();
  });

  it('assigns selected stories to an epic and shows the epic result', async () => {
    ctx.current = makeCtx({ backlog: [epic, first, second] });
    vi.mocked(bulkAssignEpic).mockResolvedValue({
      updated: [{ identifier: 'COM-1', epic_identifier: 'COM-10', error: null }],
      failed: [],
      epic_identifier: 'COM-10',
      actor: 'admin',
    });
    renderPage();

    fireEvent.click(screen.getByRole('checkbox', { name: 'Select COM-1' }));
    const bulkRegion = screen.getByRole('region', { name: 'Bulk story actions' });
    await chooseSelectOption(
      within(bulkRegion).getByRole('combobox', { name: 'Bulk epic' }),
      'COM-10 — Epic target'
    );
    fireEvent.click(within(bulkRegion).getByRole('button', { name: 'Assign epic' }));

    await waitFor(() => {
      expect(bulkAssignEpic).toHaveBeenCalledWith(['COM-1'], 'COM-10');
    });
    expect(
      await screen.findByText(/Updated 1 of 1 stories: assigned to COM-10 — Epic target/)
    ).toBeTruthy();
  });

  it('reports partial failures, keeps failed stories selected, and allows retry', async () => {
    ctx.current = makeCtx({ backlog: [epic, first, second] });
    vi.mocked(bulkUpdatePriority).mockResolvedValue({
      updated: [{ identifier: 'COM-1', priority: 2, error: null }],
      failed: [{ identifier: 'COM-2', priority: null, error: 'story COM-2 is closed' }],
      priority: 2,
      actor: 'admin',
    });
    renderPage();

    fireEvent.click(screen.getByRole('checkbox', { name: 'Select COM-1' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select COM-2' }));
    const bulkRegion = screen.getByRole('region', { name: 'Bulk story actions' });
    await chooseSelectOption(
      within(bulkRegion).getByRole('combobox', { name: 'Bulk priority' }),
      'Medium'
    );
    fireEvent.click(within(bulkRegion).getByRole('button', { name: 'Apply priority' }));

    expect(await screen.findByText(/Updated 1 of 2 stories/)).toBeTruthy();
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('COM-2: story COM-2 is closed');
    expect(screen.getByRole('checkbox', { name: 'Select COM-2' })).toBeChecked();
    expect(screen.queryByRole('checkbox', { name: 'Select COM-1' })).not.toBeChecked();
  });

  it('selects all selectable stories on the page and clears the selection', async () => {
    ctx.current = makeCtx({ backlog: [epic, first, second, doneStory], backlogFilter: 'all' });
    renderPage();

    fireEvent.click(screen.getByRole('checkbox', { name: 'Select all stories on this page' }));
    expect(screen.getByRole('checkbox', { name: 'Select COM-1' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Select COM-2' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Select COM-10' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Select COM-3' })).not.toBeChecked();
    expect(screen.getByText('3 selected')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Clear selection' }));
    expect(screen.queryByRole('region', { name: 'Bulk story actions' })).toBeNull();
    expect(screen.getByRole('checkbox', { name: 'Select COM-1' })).not.toBeChecked();
  });

  it('surfaces a thrown bulk priority error and keeps the selection for retry', async () => {
    ctx.current = makeCtx({ backlog: [epic, first] });
    vi.mocked(bulkUpdatePriority).mockRejectedValue(new Error('Server unavailable'));
    renderPage();

    fireEvent.click(screen.getByRole('checkbox', { name: 'Select COM-1' }));
    const bulkRegion = screen.getByRole('region', { name: 'Bulk story actions' });
    await chooseSelectOption(
      within(bulkRegion).getByRole('combobox', { name: 'Bulk priority' }),
      'Urgent'
    );
    fireEvent.click(within(bulkRegion).getByRole('button', { name: 'Apply priority' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Server unavailable');
    expect(screen.getByRole('checkbox', { name: 'Select COM-1' })).toBeChecked();
    expect(screen.getByText('1 selected')).toBeTruthy();
  });
});
