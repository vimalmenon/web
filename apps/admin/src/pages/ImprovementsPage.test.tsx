import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ImprovementsPage from './ImprovementsPage';
import { getImprovements } from '../lib/improvements';
import type { Improvement } from '../lib/improvements';

vi.mock('../lib/improvements', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/improvements')>()),
  getImprovements: vi.fn(),
}));

const mockedGetImprovements = vi.mocked(getImprovements);

const sampleImprovements: Improvement[] = [
  {
    id: 'ca-1',
    title: 'Raise test coverage on route inventory',
    description: 'Add regression tests for the route manifest.',
    acceptance_criteria: 'Given X, When Y, Then Z',
    priority: 'high',
    category: 'testing',
    scope: 'admin',
    evidence: 'Low coverage',
    proposer: 'code-analyst',
    status: 'proposed',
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
    priority: 'medium',
    category: 'process',
    scope: 'admin',
    evidence: 'Large PRs',
    proposer: 'product-owner',
    status: 'approved',
    story_id: null,
    epic_id: null,
    created_at: '2026-12-26T00:00:00Z',
    updated_at: '2026-12-26T00:00:00Z',
  },
  {
    id: 'or-1',
    title: 'Prefer shared components over one-off layouts',
    description: 'New pages should reuse AdminPageShell and Card.',
    acceptance_criteria: 'Given X, When Y, Then Z',
    priority: 'low',
    category: 'architecture',
    scope: 'admin',
    evidence: 'Duplication',
    proposer: 'oracle',
    status: 'proposed',
    story_id: null,
    epic_id: null,
    created_at: '2026-12-26T00:00:00Z',
    updated_at: '2026-12-26T00:00:00Z',
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  mockedGetImprovements.mockResolvedValue({
    items: sampleImprovements,
    total: sampleImprovements.length,
    limit: 100,
    offset: 0,
  });
});

afterEach(cleanup);

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/work/stories/improvements']}>
      <Routes>
        <Route path="/work/stories/improvements" element={<ImprovementsPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('ImprovementsPage', () => {
  it('renders the page heading', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Improvements', level: 1 })).toBeTruthy();
  });

  it('does not show a profile dropdown', () => {
    renderPage();
    expect(screen.queryByLabelText('Active profile')).toBeNull();
  });

  it('loads improvements from the standardized API', async () => {
    renderPage();

    await waitFor(() => {
      expect(mockedGetImprovements).toHaveBeenCalledWith({ limit: 100 });
      expect(screen.getByText('3 open')).toBeTruthy();
    });
  });

  it('renders the suggestions overview', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Suggestions', level: 2 })).toBeTruthy();
    });
  });

  it('groups suggestions by source', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Code Analyst', level: 2 })).toBeTruthy();
      expect(screen.getByRole('heading', { name: 'Product Owner', level: 2 })).toBeTruthy();
      expect(screen.getByRole('heading', { name: 'Oracle', level: 2 })).toBeTruthy();
    });
  });

  it('renders individual suggestions from the API', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('Raise test coverage on route inventory')).toBeTruthy();
      expect(screen.getByText('Split large stories into smaller deliveries')).toBeTruthy();
      expect(screen.getByText('Prefer shared components over one-off layouts')).toBeTruthy();
    });
    expect(
      screen.getByRole('link', { name: /Raise test coverage on route inventory/i })
    ).toHaveAttribute('href', '/work/stories/improvements/ca-1');
  });

  it('shows an error with retry when the API fails', async () => {
    mockedGetImprovements.mockRejectedValueOnce(new Error('Network error'));
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('Network error')).toBeTruthy();
      expect(screen.getByRole('button', { name: /retry/i })).toBeTruthy();
    });
  });

  it('shows an empty state when there are no improvements', async () => {
    mockedGetImprovements.mockResolvedValueOnce({
      items: [],
      total: 0,
      limit: 100,
      offset: 0,
    });
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('0 open')).toBeTruthy();
      expect(screen.getByText('No improvements recorded yet.')).toBeTruthy();
    });
  });

  it('links back to related story pages', () => {
    renderPage();
    const workStories = screen.getByRole('link', { name: /Work Stories/i });
    expect(workStories.getAttribute('href')).toBe('/work/stories');

    const burndown = screen.getByRole('link', { name: /Burndown/i });
    expect(burndown.getAttribute('href')).toBe('/work/stories/burndown');
  });
});
