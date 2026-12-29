import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import EpicDetailPage from './EpicDetailPage';

afterEach(cleanup);

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/work/epics/COM-1']}>
      <Routes>
        <Route path="/work/epics/:epicId" element={<EpicDetailPage />} />
      </Routes>
    </MemoryRouter>
  );
}

function jsonResponse(body: unknown) {
  return {
    ok: true,
    status: 200,
    json: async () => body,
  };
}

const epic = {
  identifier: 'COM-1',
  title: 'Improvement tracking epic',
  description: 'Build the improvement workflow',
  state: 'In Progress',
  priority: 2,
  labels: ['feature:admin-ui', 'epic'],
  acceptance_criteria: 'Given X, When Y, Then Z',
  grooming_started_at: '2026-01-01T12:00:00Z',
  grooming_completed_at: '2026-01-02T12:00:00Z',
  started_at: '2026-01-02T12:00:00Z',
  completed_at: '2026-01-06T12:00:00Z',
  qa_verdict: 'pass',
  qa_findings: 'All acceptance criteria verified',
  qa_evidence: ['https://github.com/vimalmenon/web/pull/1'],
  qa_reviewer: 'quality-analyst',
  qa_reviewed_at: '2026-01-06T12:00:00Z',
};

const child = {
  identifier: 'COM-2',
  title: 'Add list page',
  state: 'Done',
  priority: 2,
  labels: [],
  parent: 'COM-1',
  qa_verdict: 'pass',
};

function mockFetch(backlogItems: unknown[] = [epic, child], auditItems: unknown[] = []) {
  return vi.fn().mockImplementation(async (url: string) => {
    if (url.includes('/po/backlog')) {
      return jsonResponse({ items: backlogItems });
    }
    if (url.includes('/audit')) {
      return jsonResponse({ items: auditItems });
    }
    return jsonResponse({});
  });
}

describe('EpicDetailPage', () => {
  it('renders the page shell with breadcrumb', () => {
    vi.stubGlobal('fetch', vi.fn().mockReturnValue(new Promise(() => {})));
    renderPage();
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeTruthy();
  });

  it('shows loading state initially', () => {
    vi.stubGlobal('fetch', vi.fn().mockReturnValue(new Promise(() => {})));
    renderPage();
    expect(screen.getByRole('status')).toBeTruthy();
  });

  it('shows error state on fetch failure', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
      })
    );
    renderPage();
    expect(await screen.findByRole('alert')).toBeTruthy();
  });

  it('renders comprehensive epic details including labels, timeline, QA and children', async () => {
    vi.stubGlobal('fetch', mockFetch());
    renderPage();

    expect(await screen.findByRole('heading', { name: /Improvement tracking epic/i })).toBeTruthy();
    expect(screen.getByText('feature:admin-ui')).toBeTruthy();
    expect(screen.getByText('epic')).toBeTruthy();
    expect(screen.getByText('Build the improvement workflow')).toBeTruthy();
    expect(screen.getByText('Given X, When Y, Then Z')).toBeTruthy();

    // Timeline: dates and total duration
    expect(screen.getByText('Timeline')).toBeTruthy();
    expect(screen.getAllByText(/Jan 1, 2026/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Jan 2, 2026/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Jan 6, 2026/).length).toBeGreaterThan(0);
    expect(screen.getByText('5 days')).toBeTruthy();

    // QA review section
    expect(screen.getByText('QA Review')).toBeTruthy();
    expect(screen.getByText('PASS')).toBeTruthy();
    expect(screen.getByText('All acceptance criteria verified')).toBeTruthy();
    expect(screen.getByText('quality-analyst')).toBeTruthy();
    expect(screen.getByRole('link', { name: /pull\/1/ })).toBeTruthy();

    // Child stories with state and QA badge
    expect(screen.getByText('Add list page')).toBeTruthy();
    expect(screen.getByText('QA: pass')).toBeTruthy();
  });

  it('renders activity log from audit entries', async () => {
    const audit = [
      {
        id: 'audit-1',
        story_id: 'COM-1',
        field: 'state',
        old_value: 'Backlog',
        new_value: 'In Progress',
        actor: 'elara',
        source: 'qa',
        created_at: '2026-01-02T12:00:00Z',
      },
    ];
    vi.stubGlobal('fetch', mockFetch([epic, child], audit));
    renderPage();

    expect(await screen.findByText('Activity Log')).toBeTruthy();
    expect(screen.getByText(/state: Backlog → In Progress/)).toBeTruthy();
    expect(screen.getByText(/by elara/)).toBeTruthy();
  });

  it('shows epic not found state when epic is missing from backlog', async () => {
    vi.stubGlobal('fetch', mockFetch([child]));
    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Epic not found')).toBeTruthy();
    });
  });

  it('handles epic without optional timeline or QA fields', async () => {
    const minimalEpic = {
      identifier: 'COM-1',
      title: 'Minimal epic',
      state: 'Backlog',
      priority: 3,
      labels: [],
    };
    vi.stubGlobal('fetch', mockFetch([minimalEpic]));
    renderPage();

    expect(await screen.findByRole('heading', { name: /Minimal epic/i })).toBeTruthy();
    expect(screen.getByText('No child stories yet')).toBeTruthy();
    expect(screen.queryByText('Timeline')).toBeNull();
    expect(screen.queryByText('QA Review')).toBeNull();
  });

  it('navigates to story detail when clicking a child story', async () => {
    vi.stubGlobal('fetch', mockFetch());
    renderPage();

    const storyLink = await screen.findByRole('link', { name: /Add list page/i });
    expect(storyLink).toBeTruthy();
    expect(storyLink.getAttribute('href')).toBe('/work/epics/COM-1/stories/COM-2');
  });
});
