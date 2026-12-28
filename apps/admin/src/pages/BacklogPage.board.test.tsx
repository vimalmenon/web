import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import BacklogPage from './BacklogPage';
import type { BacklogItem } from '../lib/helios';
import { suggestNext } from '../lib/helios';

const ctx = vi.hoisted(() => ({ current: null as unknown }));

vi.mock('../context/ProductOwnerDataContext', () => ({
  useProductOwnerData: () => ctx.current,
  matchesBacklogFilter: (
    item: Pick<BacklogItem, 'state'>,
    filter: import('../context/ProductOwnerDataContext').BacklogFilter
  ) => {
    const done = new Set(['Done', 'Canceled', 'Archived', 'Duplicate']).has(item.state ?? '');
    if (filter === 'active') return !done;
    if (filter === 'todo') return item.state === 'Todo';
    if (filter === 'grooming') return item.state === 'Grooming';
    if (filter === 'ready') return item.state === 'Ready';
    if (filter === 'inprogress') return item.state === 'In Progress';
    if (filter === 'inreview') return item.state === 'In Review';
    if (filter === 'blocked') return item.state === 'Blocked';
    if (filter === 'done') return done;
    return true;
  },
}));

vi.mock('../lib/helios', () => ({
  checkDuplicateStories: vi.fn(),
  createStoryIntake: vi.fn(),
  deleteStory: vi.fn(),
  getMainStories: vi.fn().mockResolvedValue([]),
  getStorySpecs: vi.fn().mockResolvedValue({}),
  pickStory: vi.fn(),
  qaReview: vi.fn(),
  setStorySpecs: vi.fn(),
  suggestNext: vi.fn(),
  transitionStory: vi.fn(),
  updatePriority: vi.fn(),
}));

const story = (identifier: string, state: string, title: string): BacklogItem => ({
  identifier,
  title,
  state,
  priority: 3,
  assignee: null,
  parent: null,
  description: '',
  url: '',
  labels: [],
});

function makeCtx(
  overrides: {
    backlog?: BacklogItem[];
    backlogFilter?: 'active' | 'todo' | 'inprogress' | 'inreview' | 'blocked' | 'all' | 'done';
    error?: boolean;
    expandedId?: string | null;
    page?: number;
    priorityFilter?: 'all' | number;
    view?: 'list' | 'board' | 'grouped';
  } = {}
) {
  return {
    backlog: overrides.backlog ?? [],
    setBacklog: vi.fn(),
    dependencyMaps: {
      blockedBy: new Map(),
      blocks: new Map(),
    },
    dates: new Map(),
    loadingBacklog: false,
    error: overrides.error ?? false,
    setError: vi.fn(),
    expandedId: overrides.expandedId ?? null,
    setExpandedId: vi.fn(),
    backlogFilter: overrides.backlogFilter ?? 'active',
    setBacklogFilter: vi.fn(),
    priorityFilter: overrides.priorityFilter ?? 'all',
    setPriorityFilter: vi.fn(),
    profileFilter: 'all',
    setProfileFilter: vi.fn(),
    view: overrides.view ?? 'list',
    setView: vi.fn(),
    page: overrides.page ?? 0,
    setPage: vi.fn(),
    refreshBacklog: vi.fn(),
    loadDependencies: vi.fn(),
  };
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
  ctx.current = makeCtx({
    view: 'board',
    backlogFilter: 'all',
    backlog: [
      story('COM-T1', 'Todo', 'Todo board story'),
      story('COM-D1', 'Done', 'Done board story'),
      story('COM-B1', 'Blocked', 'Blocked board story'),
      story('COM-R1', 'In Review', 'Review board story'),
    ],
  });
  vi.mocked(suggestNext).mockResolvedValue({ recommendation: '', backlog: [], focus_mapped: true });
});

afterEach(cleanup);

describe('BacklogPage board view', () => {
  it('renders all board column headings', () => {
    render(
      <MemoryRouter>
        <BacklogPage />
      </MemoryRouter>
    );

    expect(screen.getAllByText(/^Grooming/).length).toBeGreaterThan(0);
    expect(
      screen.getByText('Ready (marked manually)').classList.contains('text-badge-success')
    ).toBe(true);
    expect(screen.getAllByText(/In Progress/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Blocked/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Done/).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('heading', { level: 4 })).toHaveLength(9);
  });

  it('shows stories in their state columns', () => {
    render(
      <MemoryRouter>
        <BacklogPage />
      </MemoryRouter>
    );

    expect(screen.getAllByText(/Todo board story/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Done board story/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Blocked board story/).length).toBeGreaterThan(0);
    const reviewColumn = screen.getByRole('heading', { name: 'In Review (1)' }).parentElement!;
    expect(within(reviewColumn).getByText('Review board story')).toBeTruthy();
  });
});
