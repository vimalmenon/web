import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import WorkStoryDetailPage from './WorkStoryDetailPage';

afterEach(cleanup);

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/work/epics/COM-1/stories/COM-1-1']}>
      <Routes>
        <Route
          path="/work/epics/:epicId/stories/:storyId"
          element={<WorkStoryDetailPage />}
        />
      </Routes>
    </MemoryRouter>
  );
}

describe('WorkStoryDetailPage', () => {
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
});
