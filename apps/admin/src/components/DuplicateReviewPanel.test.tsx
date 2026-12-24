import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DuplicateReviewPanel from './DuplicateReviewPanel';
import { scanBacklogDuplicates } from '../lib/helios';

vi.mock('../lib/helios', () => ({
  scanBacklogDuplicates: vi.fn(),
}));

const mockScan = vi.mocked(scanBacklogDuplicates);

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
});

describe('DuplicateReviewPanel', () => {
  it('shows Skeleton while loading', () => {
    mockScan.mockImplementation(() => new Promise(() => {}));
    render(<DuplicateReviewPanel />);
    expect(screen.getByText('Loading')).toBeTruthy();
  });

  it('shows ErrorNote when scan fails', async () => {
    mockScan.mockRejectedValue(new Error('Network error'));
    render(<DuplicateReviewPanel />);
    await waitFor(() =>
      expect(screen.getByText('Failed to scan for duplicate stories.')).toBeTruthy()
    );
    expect(screen.getByRole('button', { name: 'Retry scan' })).toBeTruthy();
  });

  it('shows ErrorNote when response has error field', async () => {
    mockScan.mockResolvedValue({
      pairs: [],
      clusters: [],
      total_active: 0,
      total_duplicates: 0,
      error: 'Upstream service unavailable',
    });
    render(<DuplicateReviewPanel />);
    await waitFor(() =>
      expect(screen.getByText('Failed to scan for duplicate stories.')).toBeTruthy()
    );
  });

  it('shows EmptyNote when no duplicates found', async () => {
    mockScan.mockResolvedValue({
      pairs: [],
      clusters: [],
      total_active: 50,
      total_duplicates: 0,
      error: null,
    });
    render(<DuplicateReviewPanel />);
    await waitFor(() =>
      expect(screen.getByText('No duplicate stories detected in the active backlog.')).toBeTruthy()
    );
  });

  it('shows duplicate pairs when found', async () => {
    mockScan.mockResolvedValue({
      pairs: [
        {
          story_a: {
            identifier: 'COM-1',
            title: 'Add login feature',
            state: 'Backlog',
            priority: 2,
          },
          story_b: {
            identifier: 'COM-2',
            title: 'Implement login functionality',
            state: 'Todo',
            priority: 3,
          },
          similarity: 0.85,
          shared_tokens: ['login', 'feature'],
        },
      ],
      clusters: [],
      total_active: 50,
      total_duplicates: 1,
      error: null,
    });
    render(<DuplicateReviewPanel />);
    await waitFor(() => expect(screen.getByText('Add login feature')).toBeTruthy());
    expect(screen.getByText('Implement login functionality')).toBeTruthy();
    expect(screen.getByText('85% similar')).toBeTruthy();
    expect(screen.getByText('COM-1')).toBeTruthy();
    expect(screen.getByText('COM-2')).toBeTruthy();
    expect(screen.getByText('P2')).toBeTruthy();
    expect(screen.getByText('P3')).toBeTruthy();
  });

  it('shows multiple pairs', async () => {
    mockScan.mockResolvedValue({
      pairs: [
        {
          story_a: { identifier: 'COM-1', title: 'Story A', state: 'Backlog', priority: 1 },
          story_b: { identifier: 'COM-2', title: 'Story B', state: 'Todo', priority: 2 },
          similarity: 0.9,
          shared_tokens: ['token'],
        },
        {
          story_a: { identifier: 'COM-3', title: 'Story C', state: 'In Progress', priority: 3 },
          story_b: { identifier: 'COM-4', title: 'Story D', state: 'Backlog', priority: 4 },
          similarity: 0.75,
          shared_tokens: ['other'],
        },
      ],
      clusters: [],
      total_active: 100,
      total_duplicates: 2,
      error: null,
    });
    render(<DuplicateReviewPanel />);
    await waitFor(() => expect(screen.getByText('Story A')).toBeTruthy());
    expect(screen.getByText('Story C')).toBeTruthy();
    expect(screen.getByText('90% similar')).toBeTruthy();
    expect(screen.getByText('75% similar')).toBeTruthy();
  });

  it('shows shared tokens', async () => {
    mockScan.mockResolvedValue({
      pairs: [
        {
          story_a: { identifier: 'COM-1', title: 'Story A', state: 'Backlog', priority: 1 },
          story_b: { identifier: 'COM-2', title: 'Story B', state: 'Todo', priority: 2 },
          similarity: 0.8,
          shared_tokens: ['login', 'feature', 'auth'],
        },
      ],
      clusters: [],
      total_active: 50,
      total_duplicates: 1,
      error: null,
    });
    render(<DuplicateReviewPanel />);
    await waitFor(() => expect(screen.getByText('Shared:')).toBeTruthy());
    expect(screen.getByText('login')).toBeTruthy();
    expect(screen.getByText('feature')).toBeTruthy();
    expect(screen.getByText('auth')).toBeTruthy();
    expect(screen.getByText('3 shared tokens')).toBeTruthy();
  });

  it('truncates shared tokens when more than 8', async () => {
    mockScan.mockResolvedValue({
      pairs: [
        {
          story_a: { identifier: 'COM-1', title: 'Story A', state: 'Backlog', priority: 1 },
          story_b: { identifier: 'COM-2', title: 'Story B', state: 'Todo', priority: 2 },
          similarity: 0.8,
          shared_tokens: ['t1', 't2', 't3', 't4', 't5', 't6', 't7', 't8', 't9', 't10'],
        },
      ],
      clusters: [],
      total_active: 50,
      total_duplicates: 1,
      error: null,
    });
    render(<DuplicateReviewPanel />);
    await waitFor(() => expect(screen.getByText('+2 more')).toBeTruthy());
  });

  it('allows retry on error', async () => {
    mockScan.mockRejectedValueOnce(new Error('First error')).mockResolvedValueOnce({
      pairs: [],
      clusters: [],
      total_active: 50,
      total_duplicates: 0,
      error: null,
    });
    render(<DuplicateReviewPanel />);
    await waitFor(() =>
      expect(screen.getByText('Failed to scan for duplicate stories.')).toBeTruthy()
    );
    screen.getByRole('button', { name: 'Retry scan' }).click();
    await waitFor(() =>
      expect(screen.getByText('No duplicate stories detected in the active backlog.')).toBeTruthy()
    );
  });

  it('allows rescan on success', async () => {
    mockScan
      .mockResolvedValueOnce({
        pairs: [],
        clusters: [],
        total_active: 50,
        total_duplicates: 0,
        error: null,
      })
      .mockResolvedValueOnce({
        pairs: [
          {
            story_a: { identifier: 'COM-1', title: 'Story A', state: 'Backlog', priority: 1 },
            story_b: { identifier: 'COM-2', title: 'Story B', state: 'Todo', priority: 2 },
            similarity: 0.8,
            shared_tokens: ['token'],
          },
        ],
        clusters: [],
        total_active: 50,
        total_duplicates: 1,
        error: null,
      });
    render(<DuplicateReviewPanel />);
    await waitFor(() =>
      expect(screen.getByText('No duplicate stories detected in the active backlog.')).toBeTruthy()
    );
    screen.getByRole('button', { name: 'Rescan' }).click();
    await waitFor(() => expect(screen.getByText('Story A')).toBeTruthy());
  });
});
