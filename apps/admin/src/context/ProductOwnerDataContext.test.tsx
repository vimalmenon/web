import { render, screen, waitFor, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ProductOwnerDataProvider, useProductOwnerData } from './ProductOwnerDataContext';

vi.mock('../lib/helios', () => ({
  getBacklog: vi.fn(),
  getAllStorySpecs: vi.fn(),
}));

import { getBacklog, getAllStorySpecs } from '../lib/helios';

const mockedGetBacklog = vi.mocked(getBacklog);
const mockedGetAllStorySpecs = vi.mocked(getAllStorySpecs);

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

describe('ProductOwnerDataProvider', () => {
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
