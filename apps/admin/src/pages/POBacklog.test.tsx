import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import type { useProductOwnerData } from '../context/ProductOwnerDataContext';
import type { BacklogFilter } from '../context/ProductOwnerDataContext';
import type { BacklogItem } from '../lib/helios';
import { getMainStories } from '../lib/helios';
import { unwrapListResponse, type ListResponse } from '../lib/api';
import BacklogPage from './BacklogPage';

type BacklogContext = ReturnType<typeof useProductOwnerData>;
const ctx = vi.hoisted(() => ({ current: null as BacklogContext | null }));

vi.mock('../context/ProductOwnerDataContext', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../context/ProductOwnerDataContext')>();
  return {
    ProductOwnerDataProvider: actual.ProductOwnerDataProvider,
    useProductOwnerData: () => ctx.current ?? actual.useProductOwnerData(),
    matchesBacklogFilter: (item: Pick<BacklogItem, 'state'>, filter: BacklogFilter) => {
      const done = new Set(['Done', 'Canceled', 'Archived', 'Duplicate']).has(item.state ?? '');
      if (filter === 'active') return !done;
      if (filter === 'todo') return item.state === 'Todo';
      if (filter === 'done') return done;
      return true;
    },
  };
});

vi.mock('../lib/helios', () => ({
  checkDuplicateStories: vi.fn(),
  createStoryIntake: vi.fn(),
  deleteStory: vi.fn(),
  getAllStorySpecs: vi.fn().mockResolvedValue([]),
  getBacklog: vi.fn(),
  getMainStories: vi.fn().mockResolvedValue([]),
  getStorySpecs: vi.fn().mockResolvedValue(null),
  pickMainStory: vi.fn(),
  pickStory: vi.fn(),
  qaReview: vi.fn(),
  reorderStory: vi.fn(),
  setStorySpecs: vi.fn(),
  suggestNext: vi.fn().mockResolvedValue({ recommendation: '', backlog: [], focus_mapped: true }),
  transitionStory: vi.fn(),
  updatePriority: vi.fn(),
}));

vi.mock('../lib/po', async (importOriginal) => ({
  storyProfile: (await importOriginal<typeof import('../lib/po')>()).storyProfile,
  matchesProfileFilter: (await importOriginal<typeof import('../lib/po')>()).matchesProfileFilter,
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
    { value: 'completeautomate', label: 'Completeautomate' },
    { value: 'vimalmenon', label: 'Vimalmenon' },
  ],
  DEFAULT_STORY_PROFILE: 'admin',
}));

const todoStory = (identifier: string, title = 'A Todo story'): BacklogItem => ({
  identifier,
  title,
  state: 'Todo',
  priority: 3,
  assignee: null,
  parent: null,
  description: '',
  url: '',
  labels: ['profile:admin'],
  deletable: true,
});

function makeCtx(
  overrides: {
    backlog?: BacklogItem[];
    backlogFilter?: BacklogFilter;
    loadingBacklog?: boolean;
    error?: boolean;
    profileFilter?: string;
  } = {}
): BacklogContext {
  return {
    backlog: overrides.backlog ?? [],
    setBacklog: vi.fn(),
    dependencyMaps: {
      blockedBy: new Map(),
      blocks: new Map(),
    },
    dates: new Map(),
    loadingBacklog: overrides.loadingBacklog ?? false,
    backlogLoadError: false,
    error: overrides.error ?? false,
    setError: vi.fn(),
    expandedId: null,
    setExpandedId: vi.fn(),
    backlogFilter: overrides.backlogFilter ?? 'active',
    setBacklogFilter: vi.fn(),
    priorityFilter: 'all',
    setPriorityFilter: vi.fn(),
    profileFilter: overrides.profileFilter ?? 'all',
    setProfileFilter: vi.fn(),
    view: 'list',
    setView: vi.fn(),
    page: 0,
    setPage: vi.fn(),
    refreshBacklog: vi.fn().mockResolvedValue(undefined),
    loadDependencies: vi.fn().mockResolvedValue(undefined),
  };
}

function renderPage() {
  return render(
    <MemoryRouter>
      <BacklogPage />
    </MemoryRouter>
  );
}

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

beforeEach(() => {
  vi.mocked(getMainStories).mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
  ctx.current = null;
});

it('COM-7061: filtered empty renders the active filter name and Clear filters button', async () => {
  const story = todoStory('COM-1');
  ctx.current = makeCtx({ backlog: [story], backlogFilter: 'done' });
  renderPage();

  const status = await screen.findByRole('status');
  const empty = within(status);
  expect(empty.getByText('Status: Done')).toBeTruthy();
  expect(empty.getByText(/Active filters:/).textContent).toContain('Status: Done');
  expect(empty.getByRole('button', { name: 'Clear filters' })).toBeTruthy();
});

it('COM-7061: unfiltered empty renders No stories yet', async () => {
  ctx.current = makeCtx({ backlog: [] });
  renderPage();

  expect(await screen.findByRole('heading', { name: 'No stories yet' })).toBeTruthy();
  expect(screen.queryByText('No stories match the current filter.')).toBeNull();
});

it('COM-7061: Clear filters resets filters and restores rows', async () => {
  const story = todoStory('COM-2', 'Restored backlog story');
  const base = makeCtx({ backlog: [story], backlogFilter: 'done', profileFilter: 'vimalmenon' });

  function StatefulBacklogPage() {
    const [backlogFilter, setBacklogFilter] = useState<BacklogFilter>(base.backlogFilter);
    const [profileFilter, setProfileFilter] = useState(base.profileFilter);
    ctx.current = {
      ...base,
      backlogFilter,
      setBacklogFilter,
      profileFilter,
      setProfileFilter,
    };
    return <BacklogPage />;
  }

  render(
    <MemoryRouter initialEntries={['/stories/backlog?status=done']}>
      <StatefulBacklogPage />
    </MemoryRouter>
  );

  const clear = await screen.findByRole('button', { name: 'Clear filters' });
  expect(screen.queryByText('Restored backlog story')).toBeNull();
  fireEvent.click(clear);

  expect(await screen.findByText('Restored backlog story')).toBeTruthy();
  fireEvent.click(screen.getByText('Filters'));
  expect(
    within(screen.getByRole('tablist', { name: 'Backlog status' }))
      .getByRole('tab', { name: 'Active' })
      .getAttribute('aria-selected')
  ).toBe('true');
  expect(
    (screen.getByRole('combobox', { name: 'Backlog profile' }) as HTMLSelectElement).value
  ).toBe('all');
});

it('COM-7061: loading renders Skeleton and error renders ErrorNote alert', async () => {
  ctx.current = makeCtx({ loadingBacklog: true });
  const { unmount } = renderPage();

  const loading = await screen.findByRole('status', { name: 'Loading' });
  expect(loading.getAttribute('aria-busy')).toBe('true');
  expect(loading.querySelectorAll('.animate-pulse').length).toBeGreaterThan(0);
  expect(screen.queryByText('No stories yet')).toBeNull();

  unmount();
  ctx.current = makeCtx({ error: true });
  renderPage();

  const alert = await screen.findByRole('alert');
  expect(alert.textContent).toContain('Could not reach the product-owner backend.');
  expect(within(alert).getByRole('button', { name: 'Retry' })).toBeTruthy();
  expect(screen.queryByText('No stories yet')).toBeNull();
});

it('COM-7061: unwraps a ListResponse from .items and renders the rows', async () => {
  const story = todoStory('COM-9', 'Unwrapped response story');
  const payload: ListResponse<BacklogItem> = { items: [story] };
  const unwrapped = unwrapListResponse<BacklogItem>(payload);
  expect(unwrapped.map((item) => item.identifier)).toEqual(['COM-9']);

  ctx.current = makeCtx({ backlog: unwrapped });
  renderPage();

  expect(await screen.findByText('Unwrapped response story')).toBeTruthy();
});
