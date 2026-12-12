import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import BacklogPage from './BacklogPage';
import type { BacklogFilter } from '../context/ProductOwnerDataContext';
import type { BacklogItem } from '../lib/helios';

const ctx = vi.hoisted(() => ({ current: null as unknown }));

vi.mock('../context/ProductOwnerDataContext', () => ({
  useProductOwnerData: () => ctx.current,
}));

vi.mock('../lib/helios', () => ({
  archiveStory: vi.fn(),
  cancelStory: vi.fn(),
  completeStory: vi.fn(),
  createStoryIntake: vi.fn(),
  deleteStory: vi.fn(),
  enhanceStory: vi.fn(),
  getStorySpecs: vi.fn().mockResolvedValue({}),
  pickStory: vi.fn(),
  setStorySpecs: vi.fn(),
  transitionStory: vi.fn(),
  updatePriority: vi.fn(),
}));

vi.mock('../lib/po', () => ({
  DONE_STATES: new Set(['Done', 'Canceled']),
  STATE_TONE: {},
  PRIORITY_TONE: {},
  STORY_LABELS: new Set(),
  SECTION_LABEL_TONE: {},
  priorityLabel: () => '',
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
});

function makeCtx(
  overrides: {
    backlog?: BacklogItem[];
    backlogFilter?: BacklogFilter;
    expandedId?: string | null;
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
    error: false,
    setError: vi.fn(),
    expandedId: overrides.expandedId ?? null,
    setExpandedId: vi.fn(),
    backlogFilter: overrides.backlogFilter ?? 'active',
    setBacklogFilter: vi.fn(),
    priorityFilter: 'all' as const,
    setPriorityFilter: vi.fn(),
    view: 'list' as const,
    setView: vi.fn(),
    page: 0,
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
  ctx.current = makeCtx({ backlog: [todoStory('COM-1')] });
});

afterEach(cleanup);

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
