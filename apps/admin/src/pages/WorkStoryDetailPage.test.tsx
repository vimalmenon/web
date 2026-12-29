import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import WorkStoryDetailPage from './WorkStoryDetailPage';
import { BreadcrumbProvider } from '../context/BreadcrumbContext';
import { Breadcrumbs } from '../components/Breadcrumbs';

afterEach(cleanup);

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/work/epics/COM-1/stories/COM-1-1']}>
      <BreadcrumbProvider>
        <Breadcrumbs />
        <Routes>
          <Route path="/work/epics/:epicId/stories/:storyId" element={<WorkStoryDetailPage />} />
        </Routes>
      </BreadcrumbProvider>
    </MemoryRouter>
  );
}

describe('WorkStoryDetailPage', () => {
  it('renders the page shell with breadcrumb', () => {
    vi.stubGlobal('fetch', vi.fn().mockReturnValue(new Promise(() => {})));
    renderPage();
    expect(screen.getAllByRole('navigation', { name: 'Breadcrumb' })).toHaveLength(1);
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
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
  });

  it('renders story details on success', async () => {
    const epic = {
      identifier: 'COM-1',
      title: 'Improvement tracking epic',
      state: 'In Progress',
      priority: 2,
      labels: ['feature:admin-ui'],
    };
    const story = {
      identifier: 'COM-1-1',
      title: 'Add retry button',
      description: 'Add a retry button to every error state',
      acceptance_criteria: '1. Show a retry button\n2. Retry re-attempts the fetch',
      state: 'In Progress',
      priority: 2,
      labels: ['feature:admin-ui'],
      parent: 'COM-1',
    };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ items: [epic, story] }),
      })
    );
    renderPage();

    expect(await screen.findByText('Add a retry button to every error state')).toBeTruthy();
    expect(screen.getByText(/1\. Show a retry button/)).toBeTruthy();
    expect(
      screen.getAllByRole('link', { name: /Improvement tracking epic/i }).length
    ).toBeGreaterThan(0);
    expect(screen.getAllByText('feature:admin-ui').length).toBeGreaterThan(0);
  });

  it('announces the loading state and loaded story politely, and errors assertively', async () => {
    vi.stubGlobal('fetch', vi.fn().mockReturnValue(new Promise(() => {})));
    renderPage();
    const loading = screen.getByRole('status');
    expect(loading).toHaveAttribute('aria-live', 'polite');
    expect(loading).toHaveAttribute('aria-busy', 'true');
    expect(loading.textContent).toContain('Loading story...');
    cleanup();

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          items: [
            {
              identifier: 'COM-1',
              title: 'Epic one',
              description: 'Epic description',
              state: 'In Progress',
              priority: 2,
              labels: [],
            },
            {
              identifier: 'COM-1-1',
              title: 'Story one',
              description: 'Story description',
              state: 'Done',
              priority: 3,
              labels: [],
              parent: 'COM-1',
            },
          ],
        }),
      })
    );
    renderPage();
    const announcement = await screen.findByTestId('story-loaded-announcement');
    expect(announcement).toHaveAttribute('aria-live', 'polite');
    expect(announcement).toHaveAttribute('aria-atomic', 'true');
    expect(announcement.textContent).toBe('Story loaded: Story one. Done.');
    cleanup();

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
      })
    );
    renderPage();
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveAttribute('aria-live', 'assertive');
    expect(alert).toHaveAttribute('aria-atomic', 'true');
  });
});
