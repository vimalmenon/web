import { act, render, screen, waitFor, cleanup, fireEvent, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  filterBacklog,
  matchesBacklogFilter,
  ProductOwnerDataProvider,
  useProductOwnerData,
  type BacklogFilter,
} from './ProductOwnerDataContext';

vi.mock('../lib/helios', () => ({
  getBacklog: vi.fn(),
  getAllStorySpecs: vi.fn(),
}));

import { getBacklog, getAllStorySpecs, type BacklogItem } from '../lib/helios';

const mockedGetBacklog = vi.mocked(getBacklog);
const mockedGetAllStorySpecs = vi.mocked(getAllStorySpecs);

function backlogItem(identifier: string, state: BacklogItem['state']): BacklogItem {
  return {
    identifier,
    title: `Story ${identifier}`,
    state,
    priority: 3,
    assignee: null,
    parent: null,
    url: null,
    description: '',
    labels: [],
  };
}

const mixed = [
  backlogItem('COM-BACKLOG', 'Backlog'),
  backlogItem('COM-TODO', 'Todo'),
  backlogItem('COM-PENDING', 'Pending'),
  backlogItem('COM-GROOMING', 'Grooming'),
  backlogItem('COM-READY', 'Ready'),
  backlogItem('COM-INPROGRESS', 'In Progress'),
  backlogItem('COM-INREVIEW', 'In Review'),
  backlogItem('COM-BLOCKED', 'Blocked'),
  backlogItem('COM-DONE', 'Done'),
  backlogItem('COM-CANCELED', 'Canceled'),
  backlogItem('COM-ARCHIVED', 'Archived'),
  backlogItem('COM-DUPLICATE', 'Duplicate'),
  backlogItem('COM-UNKNOWN', 'Mystery'),
  backlogItem('COM-EMPTY', ''),
  backlogItem('COM-NULL', null),
  backlogItem('COM-UNDEF', undefined as unknown as string),
];

const EXPECTED: Record<BacklogFilter, string[]> = {
  all: [
    'COM-BACKLOG',
    'COM-TODO',
    'COM-PENDING',
    'COM-GROOMING',
    'COM-READY',
    'COM-INPROGRESS',
    'COM-INREVIEW',
    'COM-BLOCKED',
    'COM-DONE',
    'COM-CANCELED',
    'COM-ARCHIVED',
    'COM-DUPLICATE',
    'COM-UNKNOWN',
    'COM-EMPTY',
    'COM-NULL',
    'COM-UNDEF',
  ],
  active: [
    'COM-BACKLOG',
    'COM-TODO',
    'COM-PENDING',
    'COM-GROOMING',
    'COM-READY',
    'COM-INPROGRESS',
    'COM-INREVIEW',
    'COM-BLOCKED',
    'COM-UNKNOWN',
    'COM-EMPTY',
    'COM-NULL',
    'COM-UNDEF',
  ],
  todo: ['COM-TODO'],
  grooming: ['COM-GROOMING'],
  ready: ['COM-READY'],
  inprogress: ['COM-INPROGRESS'],
  inreview: ['COM-INREVIEW'],
  blocked: ['COM-BLOCKED'],
  done: ['COM-DONE', 'COM-CANCELED', 'COM-ARCHIVED', 'COM-DUPLICATE'],
};
const filters = Object.keys(EXPECTED) as BacklogFilter[];

function FilterConsumer() {
  const { backlog, backlogFilter, setBacklogFilter } = useProductOwnerData();

  return (
    <>
      <output data-testid="filter">{backlogFilter}</output>
      {filters.map((filter) => (
        <button key={filter} type="button" onClick={() => setBacklogFilter(filter)}>
          filter-{filter}
        </button>
      ))}
      <ul>
        {filterBacklog(backlog, backlogFilter).map((item) => (
          <li key={item.identifier}>{item.identifier}</li>
        ))}
      </ul>
    </>
  );
}

function Consumer() {
  const { dates, dependencyMaps } = useProductOwnerData();
  const { blockedBy, blocks } = dependencyMaps;

  return (
    <>
      <span>started:COM-1={dates.get('COM-1')?.started_at ?? 'null'}</span>
      <span>completed:COM-1={dates.get('COM-1')?.completed_at ?? 'null'}</span>
      <span>blockedBy:COM-1={blockedBy.get('COM-1')?.join(',') ?? 'none'}</span>
      <span>blocks:COM-0={blocks.get('COM-0')?.join(',') ?? 'none'}</span>
    </>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(cleanup);

it('returns the exact subset for every BacklogFilter', () => {
  for (const filter of filters) {
    expect(filterBacklog(mixed, filter).map((item) => item.identifier)).toEqual(EXPECTED[filter]);
    for (const item of mixed) {
      expect(matchesBacklogFilter(item, filter), `${item.identifier} for ${filter}`).toBe(
        EXPECTED[filter].includes(item.identifier)
      );
    }
  }
});

describe('ProductOwnerDataProvider', () => {
  it('queues a refresh requested while a backlog request is in flight', async () => {
    let resolveBacklog: (items: BacklogItem[]) => void = () => undefined;
    mockedGetBacklog.mockReset().mockReturnValueOnce(
      new Promise((resolve) => {
        resolveBacklog = resolve;
      })
    );
    mockedGetBacklog.mockResolvedValue([]);
    mockedGetAllStorySpecs.mockResolvedValue([]);

    function RefreshConsumer() {
      const { refreshBacklog } = useProductOwnerData();
      return <button onClick={() => void refreshBacklog()}>Refresh backlog</button>;
    }

    render(
      <ProductOwnerDataProvider>
        <RefreshConsumer />
      </ProductOwnerDataProvider>
    );
    await waitFor(() => expect(mockedGetBacklog).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: 'Refresh backlog' }));
    expect(mockedGetBacklog).toHaveBeenCalledTimes(1);

    await act(async () => resolveBacklog([]));
    await waitFor(() => expect(mockedGetBacklog).toHaveBeenCalledTimes(2));
  });

  it('defaults to active and applies every backlog filter when selected', async () => {
    mockedGetBacklog.mockResolvedValue(mixed);
    mockedGetAllStorySpecs.mockResolvedValue([]);

    render(
      <ProductOwnerDataProvider>
        <FilterConsumer />
      </ProductOwnerDataProvider>
    );

    const list = within(screen.getByRole('list'));
    const identifiers = () => list.queryAllByRole('listitem').map((item) => item.textContent);
    const filterOutput = screen.getByTestId('filter');
    await waitFor(() => expect(identifiers()).toEqual(EXPECTED.active));
    expect(filterOutput.textContent).toBe('active');

    for (const filter of filters) {
      fireEvent.click(screen.getByRole('button', { name: `filter-${filter}` }));
      expect(filterOutput.textContent).toBe(filter);
      expect(identifiers()).toEqual(EXPECTED[filter]);
    }
  });

  it('derives dates from backlog items, not specs', async () => {
    mockedGetBacklog.mockResolvedValue([
      {
        identifier: 'COM-1',
        title: 'T',
        state: 'Todo',
        priority: 3,
        assignee: null,
        parent: null,
        url: null,
        description: '',
        labels: [],
        started_at: '2026-12-10T08:00:00Z',
        completed_at: null,
      },
    ]);
    mockedGetAllStorySpecs.mockResolvedValue([]);

    render(
      <ProductOwnerDataProvider>
        <Consumer />
      </ProductOwnerDataProvider>
    );

    expect(await screen.findByText(/started:COM-1=2026-12-10T08:00:00Z/)).toBeTruthy();
    expect(await screen.findByText(/completed:COM-1=null/)).toBeTruthy();
  });

  it('derives null dates when backlog items lack them', async () => {
    mockedGetBacklog.mockResolvedValue([
      {
        identifier: 'COM-2',
        title: 'T',
        state: 'Todo',
        priority: 3,
        assignee: null,
        parent: null,
        url: null,
        description: '',
        labels: [],
      },
    ]);
    mockedGetAllStorySpecs.mockResolvedValue([]);

    render(
      <ProductOwnerDataProvider>
        <Consumer />
      </ProductOwnerDataProvider>
    );

    await waitFor(() => expect(screen.getByText('started:COM-1=null')).toBeTruthy());
  });

  it('still builds dependency maps from specs blocked_by', async () => {
    mockedGetBacklog.mockResolvedValue([]);
    mockedGetAllStorySpecs.mockResolvedValue([
      {
        identifier: 'COM-1',
        acceptance_criteria: '',
        test_notes: '',
        copilot_prompt: '',
        blocked_by: ['COM-0'],
        test_evidence: [],
        started_at: null,
        completed_at: null,
      },
    ]);

    render(
      <ProductOwnerDataProvider>
        <Consumer />
      </ProductOwnerDataProvider>
    );

    expect(await screen.findByText('blockedBy:COM-1=COM-0')).toBeTruthy();
    expect(await screen.findByText('blocks:COM-0=COM-1')).toBeTruthy();
  });
});
