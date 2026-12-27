import { cleanup, render, screen } from '@testing-library/react';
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
});
