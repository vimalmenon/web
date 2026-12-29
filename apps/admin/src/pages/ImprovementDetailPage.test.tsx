import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ImprovementDetailPage from './ImprovementDetailPage';
import { getImprovement, updateImprovementStatus, type Improvement } from '../lib/improvements';
import { BreadcrumbProvider } from '../context/BreadcrumbContext';
import { Breadcrumbs } from '../components/Breadcrumbs';

vi.mock('../lib/improvements', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/improvements')>();
  return {
    ...actual,
    getImprovement: vi.fn(),
    updateImprovementStatus: vi.fn(),
  };
});

const improvements: Record<string, Improvement> = {
  'imp-1': {
    id: 'imp-1',
    title: 'Raise test coverage on route inventory',
    description:
      'Add regression tests for the route manifest and overlap report so route moves fail fast.',
    acceptance_criteria:
      '- Route manifest has 90%+ coverage\n- Overlap report has tests for duplicate detection\n- CI passes with new tests',
    priority: 'medium',
    category: 'Code Quality',
    scope: 'admin',
    evidence: 'https://github.com/vimalmenon/web/pull/123',
    proposer: 'Code Analyst',
    status: 'proposed',
    story_id: null,
    epic_id: null,
    created_at: '2026-12-20T10:00:00Z',
    updated_at: '2026-12-20T10:00:00Z',
  },
  'imp-2': {
    id: 'imp-2',
    title: 'Extract shared progress-bar primitive',
    description:
      'Progress bars are duplicated across pages; consolidate them into a shared ui/* component.',
    acceptance_criteria:
      '- Shared ProgressBar component in components/ui\n- All existing progress bars migrated\n- Visual regression tests pass',
    priority: 'low',
    category: 'Code Quality',
    scope: 'vimalmenon',
    evidence: 'https://github.com/vimalmenon/web/issues/456',
    proposer: 'Code Analyst',
    status: 'approved',
    story_id: null,
    epic_id: null,
    created_at: '2026-12-19T14:30:00Z',
    updated_at: '2026-12-21T09:15:00Z',
  },
  'imp-3': {
    id: 'imp-3',
    title: 'Split large stories into smaller deliveries',
    description:
      'Stories spanning more than one page of work should be broken down so each lands in one PR.',
    acceptance_criteria:
      '- Stories > 1 page of work are split\n- Each story has clear acceptance criteria\n- Stories can be completed in single PR',
    priority: 'high',
    category: 'Process',
    scope: 'home',
    evidence: '',
    proposer: 'Product Owner',
    status: 'converted',
    story_id: 'COM-100',
    epic_id: 'COM-10',
    created_at: '2026-12-18T11:00:00Z',
    updated_at: '2026-12-22T16:45:00Z',
  },
};

function renderPage(id: string) {
  return render(
    <MemoryRouter initialEntries={[`/work/stories/improvements/${id}`]}>
      <BreadcrumbProvider>
        <Breadcrumbs />
        <Routes>
          <Route path="/work/stories/improvements/:id" element={<ImprovementDetailPage />} />
        </Routes>
      </BreadcrumbProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.mocked(getImprovement).mockReset();
  vi.mocked(updateImprovementStatus).mockReset();
  vi.mocked(getImprovement).mockImplementation(async (id) => {
    const found = improvements[id];
    if (!found) throw new Error('Failed to fetch improvement: 404');
    return found;
  });
  vi.mocked(updateImprovementStatus).mockImplementation(async (id, status) => ({
    ...improvements[id],
    status,
    updated_at: '2026-12-28T00:00:00Z',
  }));
});

afterEach(cleanup);

describe('ImprovementDetailPage', () => {
  it('shows a loading skeleton initially', () => {
    vi.mocked(getImprovement).mockReturnValueOnce(new Promise(() => undefined));
    renderPage('imp-1');
    expect(screen.getByText('Loading improvement details')).toBeTruthy();
  });

  it('fetches the improvement by id and renders all fields', async () => {
    renderPage('imp-1');

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Raise test coverage/i })).toBeTruthy();
    });

    expect(getImprovement).toHaveBeenCalledWith('imp-1');
    expect(screen.getByText(/Add regression tests for the route manifest/i)).toBeTruthy();
    expect(screen.getByText(/Route manifest has 90%\+ coverage/i)).toBeTruthy();
    expect(screen.getByText('Proposed')).toBeTruthy();
    expect(screen.getByText('Priority medium')).toBeTruthy();
    expect(screen.getByText('Code Quality')).toBeTruthy();
    expect(screen.getByText('admin')).toBeTruthy();
    expect(screen.getByText('Code Analyst')).toBeTruthy();
    const dateElements = screen.getAllByText(/Dec 20, 2026/i);
    expect(dateElements.length).toBeGreaterThanOrEqual(1);
  });

  it('shows an ErrorNote when the improvement is not found (404)', async () => {
    renderPage('unknown-id');

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Improvement not found.');
    });
  });

  it('shows an ErrorNote with Retry on API failure and retries', async () => {
    vi.mocked(getImprovement)
      .mockRejectedValueOnce(new Error('Failed to fetch improvement: 500'))
      .mockResolvedValueOnce(improvements['imp-1']);
    renderPage('imp-1');

    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to fetch improvement: 500');
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Raise test coverage/i })).toBeTruthy();
    });
    expect(getImprovement).toHaveBeenCalledTimes(2);
  });

  it('renders evidence URLs as clickable links', async () => {
    renderPage('imp-1');

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Raise test coverage/i })).toBeTruthy();
    });

    const links = screen.getAllByRole('link');
    const evidenceLinks = links.filter((link) => link.getAttribute('href')?.startsWith('https://'));
    expect(evidenceLinks.length).toBeGreaterThan(0);
    expect(evidenceLinks[0].getAttribute('href')).toBe(
      'https://github.com/vimalmenon/web/pull/123'
    );
    expect(evidenceLinks[0].getAttribute('target')).toBe('_blank');
    expect(evidenceLinks[0].getAttribute('rel')).toContain('noopener');
  });

  it('shows Approve/Reject/Delay buttons for proposed status', async () => {
    renderPage('imp-1');

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Raise test coverage/i })).toBeTruthy();
    });

    expect(screen.getByRole('button', { name: /Approve/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Reject/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Delay/i })).toBeTruthy();
  });

  it('does not show action buttons for approved status', async () => {
    renderPage('imp-2');

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Extract shared progress-bar/i })).toBeTruthy();
    });

    expect(screen.queryByRole('button', { name: /Approve/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Reject/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Delay/i })).toBeNull();
  });

  it('shows story and epic links for converted status', async () => {
    renderPage('imp-3');

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Split large stories/i })).toBeTruthy();
    });

    expect(screen.getByText('Converted')).toBeTruthy();
    expect(screen.getByText('Converted To')).toBeTruthy();

    const storyLink = screen.getByRole('link', { name: /^COM-100$/i });
    expect(storyLink.getAttribute('href')).toBe('/work/stories/epics/COM-100');

    const epicLink = screen.getByRole('link', { name: /^COM-10$/i });
    expect(epicLink.getAttribute('href')).toBe('/work/epics/COM-10');
  });

  it('calls PATCH for the new status when Approve is clicked', async () => {
    renderPage('imp-1');

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Raise test coverage/i })).toBeTruthy();
    });

    expect(screen.getByText('Proposed')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Approve/i }));

    await waitFor(() => {
      expect(updateImprovementStatus).toHaveBeenCalledWith('imp-1', 'approved');
      expect(screen.getByText('Approved')).toBeTruthy();
    });
    expect(screen.queryByRole('button', { name: /Approve/i })).toBeNull();
  });

  it('updates status when Reject or Delay is clicked', async () => {
    renderPage('imp-1');

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Raise test coverage/i })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: /Reject/i }));
    await waitFor(() => expect(updateImprovementStatus).toHaveBeenCalledWith('imp-1', 'rejected'));

    cleanup();
    vi.mocked(getImprovement).mockResolvedValueOnce(improvements['imp-1']);
    renderPage('imp-1');
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Raise test coverage/i })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: /Delay/i }));
    await waitFor(() => expect(updateImprovementStatus).toHaveBeenCalledWith('imp-1', 'delayed'));
  });

  it('has a back link to the improvements list', async () => {
    renderPage('imp-1');

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Raise test coverage/i })).toBeTruthy();
    });

    const backLink = screen.getByRole('link', { name: /Back to Improvements/i });
    expect(backLink.getAttribute('href')).toBe('/work/stories/improvements');
  });

  it('is mobile responsive with proper touch targets', async () => {
    renderPage('imp-1');

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Raise test coverage/i })).toBeTruthy();
    });

    const backLink = screen.getByRole('link', { name: /Back to Improvements/i });
    expect(backLink.getAttribute('href')).toBe('/work/stories/improvements');
    expect(backLink.classList.contains('min-h-11')).toBe(true);

    const approveButton = screen.getByRole('button', { name: /Approve/i });
    expect(approveButton.classList.contains('min-h-11')).toBe(true);
    expect(approveButton.classList.contains('w-full')).toBe(true);
    expect(approveButton.classList.contains('sm:w-auto')).toBe(true);
  });

  it('renders breadcrumb navigation', async () => {
    renderPage('imp-1');

    await waitFor(() => {
      expect(screen.getAllByRole('navigation', { name: 'Breadcrumb' })).toHaveLength(1);
    });

    const breadcrumbs = screen.getAllByRole('navigation', { name: 'Breadcrumb' });
    expect(breadcrumbs).toHaveLength(1);
    const breadcrumb = breadcrumbs[0];
    expect(breadcrumb).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Work' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Improvements' })).toBeTruthy();
  });
});
