import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ImprovementsPage from './ImprovementsPage';

// Mock the improvements API module
vi.mock('../lib/improvements', () => ({
  listImprovements: vi.fn(),
}));

import { listImprovements } from '../lib/improvements';

const mockListImprovements = vi.mocked(listImprovements);

afterEach(cleanup);
beforeEach(() => {
  vi.clearAllMocks();
});

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/work/stories/improvements']}>
      <Routes>
        <Route path="/work/stories/improvements" element={<ImprovementsPage />} />
      </Routes>
    </MemoryRouter>
  );
}

const sampleImprovements = [
  {
    id: 'ca-1',
    title: 'Raise test coverage on route inventory',
    description: 'Add regression tests for the route manifest.',
    acceptance_criteria: 'Given X, When Y, Then Z',
    priority: 'high' as const,
    category: 'testing',
    scope: 'admin' as const,
    evidence: 'Low coverage',
    proposer: 'code-analyst',
    status: 'proposed' as const,
    story_id: null,
    epic_id: null,
    created_at: '2026-12-26T00:00:00Z',
    updated_at: '2026-12-26T00:00:00Z',
  },
  {
    id: 'po-1',
    title: 'Split large stories into smaller deliveries',
    description: 'Stories spanning more than one page should be broken down.',
    acceptance_criteria: 'Given X, When Y, Then Z',
    priority: 'medium' as const,
    category: 'process',
    scope: 'admin' as const,
    evidence: 'Large PRs',
    proposer: 'product-owner',
    status: 'approved' as const,
    story_id: 'story-123',
    epic_id: null,
    created_at: '2026-12-26T00:00:00Z',
    updated_at: '2026-12-26T00:00:00Z',
  },
  {
    id: 'or-1',
    title: 'Prefer shared components over one-off layouts',
    description: 'New pages should reuse AdminPageShell and Card.',
    acceptance_criteria: 'Given X, When Y, Then Z',
    priority: 'low' as const,
    category: 'architecture',
    scope: 'admin' as const,
    evidence: 'Duplication',
    proposer: 'oracle',
    status: 'proposed' as const,
    story_id: null,
    epic_id: null,
    created_at: '2026-12-26T00:00:00Z',
    updated_at: '2026-12-26T00:00:00Z',
  },
];

describe('ImprovementsPage', () => {
  it('renders the page heading', () => {
    mockListImprovements.mockResolvedValueOnce({
      items: [],
      total: 0,
      limit: 100,
      offset: 0,
    });
    renderPage();
    expect(screen.getByRole('heading', { name: 'Improvements', level: 1 })).toBeTruthy();
  });

  it('does not show a profile dropdown', () => {
    mockListImprovements.mockResolvedValueOnce({
      items: [],
      total: 0,
      limit: 100,
      offset: 0,
    });
    renderPage();
    expect(screen.queryByLabelText('Active profile')).toBeNull();
  });

  it('calls the standardized /api/v1/improvements endpoint via listImprovements', async () => {
    mockListImprovements.mockResolvedValueOnce({
      items: sampleImprovements,
      total: 3,
      limit: 100,
      offset: 0,
    });

    renderPage();

    await waitFor(() => {
      expect(mockListImprovements).toHaveBeenCalledWith({ limit: 100 });
    });
  });

  it('shows loading state initially', () => {
    mockListImprovements.mockImplementation(
      () => new Promise(() => {}) // never resolves
    );
    renderPage();
    expect(screen.getByText('Loading improvements…')).toBeTruthy();
    expect(screen.getByText('Loading…')).toBeTruthy();
  });

  it('renders the suggestions overview with count from API', async () => {
    mockListImprovements.mockResolvedValueOnce({
      items: sampleImprovements,
      total: 3,
      limit: 100,
      offset: 0,
    });

    renderPage();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Suggestions', level: 2 })).toBeTruthy();
      expect(screen.getByText('3 open')).toBeTruthy();
    });
  });

  it('groups suggestions by source based on proposer', async () => {
    mockListImprovements.mockResolvedValueOnce({
      items: sampleImprovements,
      total: 3,
      limit: 100,
      offset: 0,
    });

    renderPage();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Code Analyst', level: 2 })).toBeTruthy();
      expect(screen.getByRole('heading', { name: 'Product Owner', level: 2 })).toBeTruthy();
      expect(screen.getByRole('heading', { name: 'Oracle', level: 2 })).toBeTruthy();
    });
  });

  it('renders individual suggestions with status badges', async () => {
    mockListImprovements.mockResolvedValueOnce({
      items: sampleImprovements,
      total: 3,
      limit: 100,
      offset: 0,
    });

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Raise test coverage on route inventory')).toBeTruthy();
      expect(screen.getByText('Split large stories into smaller deliveries')).toBeTruthy();
      expect(screen.getByText('Prefer shared components over one-off layouts')).toBeTruthy();
    });

    // Status badges
    expect(screen.getAllByText('proposed').length).toBeGreaterThan(0);
    expect(screen.getByText('approved')).toBeTruthy();
  });

  it('shows linked story when story_id is present', async () => {
    mockListImprovements.mockResolvedValueOnce({
      items: sampleImprovements,
      total: 3,
      limit: 100,
      offset: 0,
    });

    renderPage();

    await waitFor(() => {
      const storyLink = screen.getByRole('link', { name: /View linked story/i });
      expect(storyLink).toBeTruthy();
      expect(storyLink.getAttribute('href')).toBe('/stories/story-123');
    });
  });

  it('shows error message when API call fails', async () => {
    mockListImprovements.mockRejectedValueOnce(new Error('Network error'));

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Network error')).toBeTruthy();
    });
  });

  it('shows empty state when no improvements exist', async () => {
    mockListImprovements.mockResolvedValueOnce({
      items: [],
      total: 0,
      limit: 100,
      offset: 0,
    });

    renderPage();

    await waitFor(() => {
      expect(screen.getByText('0 open')).toBeTruthy();
      expect(screen.getByText('No suggestions from Code Analyst.')).toBeTruthy();
      expect(screen.getByText('No suggestions from Product Owner.')).toBeTruthy();
      expect(screen.getByText('No suggestions from Oracle.')).toBeTruthy();
    });
  });

  it('links back to related story pages', () => {
    mockListImprovements.mockResolvedValueOnce({
      items: [],
      total: 0,
      limit: 100,
      offset: 0,
    });
    renderPage();
    const workStories = screen.getByRole('link', { name: /Work Stories/i });
    expect(workStories.getAttribute('href')).toBe('/work/stories');

    const burndown = screen.getByRole('link', { name: /Burndown/i });
    expect(burndown.getAttribute('href')).toBe('/work/stories/burndown');
  });
});
