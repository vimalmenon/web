import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import WorkPage from './WorkPage';

afterEach(cleanup);

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        items: [
          {
            identifier: 'COM-1',
            title: 'Test Epic',
            state: 'In Progress',
            priority: 2,
            labels: ['epic'],
          },
          {
            identifier: 'COM-2',
            title: 'Another Epic',
            state: 'Done',
            priority: 3,
            labels: ['epic'],
          },
        ],
      }),
    })
  );
});

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/work/epics']}>
      <Routes>
        <Route path="/work/epics" element={<WorkPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('WorkPage', () => {
  it('renders the page heading', async () => {
    renderPage();
    expect(
      await screen.findByRole('heading', { name: 'Epics', level: 1 })
    ).toBeTruthy();
  });

  it('renders breadcrumb navigation', async () => {
    renderPage();
    expect(await screen.findByRole('navigation', { name: 'Breadcrumb' })).toBeTruthy();
  });

  it('renders the epics list with proper roles', async () => {
    renderPage();
    const list = await screen.findByRole('list', { name: 'Epics list' });
    expect(list).toBeTruthy();
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(2);
  });

  it('renders epic cards with state and priority badges', async () => {
    renderPage();
    expect(await screen.findByText('Test Epic')).toBeTruthy();
    expect(await screen.findByText('In Progress')).toBeTruthy();
    expect(await screen.findByText('Priority: High')).toBeTruthy();
  });

  it('links to epic detail pages', async () => {
    renderPage();
    const list = await screen.findByRole('list', { name: 'Epics list' });
    const link = within(list).getByRole('link', { name: /Test Epic/ });
    expect(link.getAttribute('href')).toBe('/work/epics/COM-1');
  });

  it('shows loading state initially', () => {
    vi.stubGlobal('fetch', vi.fn().mockReturnValue(new Promise(() => {})));
    renderPage();
    expect(screen.getByRole('status')).toBeTruthy();
  });

  it('shows empty state when no epics', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ items: [] }),
      })
    );
    renderPage();
    expect(await screen.findByText('No epics found')).toBeTruthy();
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
