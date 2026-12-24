import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import GovernanceDriftPanel from './GovernanceDriftPanel';
import { getGovernanceDrift, takeGovernanceSnapshot } from '../lib/helios';

vi.mock('../lib/helios', () => ({
  getGovernanceDrift: vi.fn(),
  takeGovernanceSnapshot: vi.fn(),
}));

const mockGetDrift = vi.mocked(getGovernanceDrift);
const mockTakeSnapshot = vi.mocked(takeGovernanceSnapshot);

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
});

describe('GovernanceDriftPanel', () => {
  it('shows Skeleton while loading', () => {
    mockGetDrift.mockImplementation(() => new Promise(() => {})); // never resolves
    render(<GovernanceDriftPanel />);
    expect(screen.getByText('Loading')).toBeTruthy();
  });

  it('shows EmptyNote with Take snapshot button when no snapshot exists', async () => {
    mockGetDrift.mockResolvedValue({
      has_snapshot: false,
      snapshot_id: null,
      snapshot_created_at: null,
      items: [],
    });
    render(<GovernanceDriftPanel />);
    await waitFor(() =>
      expect(screen.getByText('No governance snapshot exists yet.')).toBeTruthy()
    );
    expect(screen.getByRole('button', { name: 'Take snapshot' })).toBeTruthy();
  });

  it('shows ErrorNote when drift endpoint fails', async () => {
    mockGetDrift.mockRejectedValue(new Error('Network error'));
    render(<GovernanceDriftPanel />);
    await waitFor(() => expect(screen.getByText('Could not load governance drift.')).toBeTruthy());
  });

  it('renders drift items with correct badges and timestamps', async () => {
    mockGetDrift.mockResolvedValue({
      has_snapshot: true,
      snapshot_id: 'latest',
      snapshot_created_at: '2026-12-24T10:00:00Z',
      items: [
        {
          kind: 'added',
          story_id: 'COM-100',
          field: null,
          old_value: null,
          new_value: null,
          timestamp: '2026-12-24T09:00:00Z',
          audit_ref: null,
        },
        {
          kind: 'removed',
          story_id: 'COM-99',
          field: null,
          old_value: null,
          new_value: null,
          timestamp: '2026-12-24T08:00:00Z',
          audit_ref: null,
        },
        {
          kind: 'changed',
          story_id: 'COM-98',
          field: 'priority',
          old_value: 2,
          new_value: 1,
          timestamp: '2026-12-24T07:00:00Z',
          audit_ref: 'audit-123',
        },
      ],
    });
    render(<GovernanceDriftPanel />);
    await waitFor(() => expect(screen.getByText('COM-100')).toBeTruthy());
    expect(screen.getByText('COM-99')).toBeTruthy();
    expect(screen.getByText('COM-98')).toBeTruthy();
    expect(screen.getByText('Added')).toBeTruthy();
    expect(screen.getByText('Removed')).toBeTruthy();
    expect(screen.getByText('Changed')).toBeTruthy();
    expect(screen.getByText('priority: 2 → 1')).toBeTruthy();
    expect(screen.getByText('View audit entry')).toBeTruthy();
  });

  it('shows Show all toggle when more than 5 items', async () => {
    const items = Array.from({ length: 7 }, (_, i) => ({
      kind: 'added' as const,
      story_id: `COM-${100 + i}`,
      field: null,
      old_value: null,
      new_value: null,
      timestamp: `2026-12-24T${String(10 - i).padStart(2, '0')}:00:00Z`,
      audit_ref: null,
    }));
    mockGetDrift.mockResolvedValue({
      has_snapshot: true,
      snapshot_id: 'latest',
      snapshot_created_at: '2026-12-24T10:00:00Z',
      items,
    });
    render(<GovernanceDriftPanel />);
    await waitFor(() => expect(screen.getByText('COM-100')).toBeTruthy());
    expect(screen.getByText('Show all (7)')).toBeTruthy();
    expect(screen.queryByText('COM-106')).toBeNull(); // not visible yet
    fireEvent.click(screen.getByText('Show all (7)'));
    expect(screen.getByText('COM-106')).toBeTruthy();
    expect(screen.getByText('Show less')).toBeTruthy();
  });

  it('calls takeGovernanceSnapshot and reloads when Take snapshot is clicked', async () => {
    mockGetDrift.mockResolvedValueOnce({
      has_snapshot: false,
      snapshot_id: null,
      snapshot_created_at: null,
      items: [],
    });
    mockTakeSnapshot.mockResolvedValue({
      id: 'latest',
      created_at: '2026-12-24T10:00:00Z',
      story_count: 10,
    });
    mockGetDrift.mockResolvedValueOnce({
      has_snapshot: true,
      snapshot_id: 'latest',
      snapshot_created_at: '2026-12-24T10:00:00Z',
      items: [],
    });
    render(<GovernanceDriftPanel />);
    await waitFor(() =>
      expect(screen.getByText('No governance snapshot exists yet.')).toBeTruthy()
    );
    fireEvent.click(screen.getByRole('button', { name: 'Take snapshot' }));
    await waitFor(() => expect(mockTakeSnapshot).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByText('No drift since last snapshot.')).toBeTruthy());
  });
});
