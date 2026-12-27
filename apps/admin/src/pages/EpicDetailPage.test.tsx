import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import EpicDetailPage from './EpicDetailPage';

afterEach(cleanup);

const mockEpic = {
  identifier: 'COM-1',
  title: 'Test Epic',
  description: 'Test description',
  state: 'In Progress',
  priority: 2,
  labels: ['epic'],
  acceptance_criteria: 'Test AC',
};

const mockStories = [
  {
    identifier: 'COM-1-1',
    title: 'Child Story 1',
    state: 'Ready',
    priority: 3,
    labels: [],
    parent: 'COM-1',
  },
];

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation((url: string) => {
      if (url.includes('/po/issues/COM-1') && !url.endsWith('/po/issues')) {
        return Promise.resolve({
          ok: true,
          json: async () => mockEpic,
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({ items: mockStories }),
      });
    })
  );
});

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
  it('renders the epic title as heading', async () => {
    renderPage();
    expect(
      await screen.findByRole('heading', { name: 'Test Epic', level: 1 })
    ).toBeTruthy();
  });

  it('renders breadcrumb with Epics link', async () => {
    renderPage();
    const nav = await screen.findByRole('navigation', { name: 'Breadcrumb' });
    expect(nav).toBeTruthy();
  });

  it('renders the description section', async () => {
    renderPage();
    expect(
      await screen.findByRole('heading', { name: /Description/, level: 2 })
    ).toBeTruthy();
    expect(await screen.findByText('Test description')).toBeTruthy();
  });

  it('renders the acceptance criteria section', async () => {
    renderPage();
    expect(
      await screen.findByRole('heading', { name: /Acceptance Criteria/, level: 2 })
    ).toBeTruthy();
  });

  it('renders child stories list', async () => {
    renderPage();
    expect(
      await screen.findByRole('heading', { name: /Child Stories/, level: 2 })
    ).toBeTruthy();
    expect(await screen.findByText('Child Story 1')).toBeTruthy();
  });

  it('links to child story detail pages', async () => {
    renderPage();
    const list = await screen.findByRole('list', { name: /Child Stories/ });
    const link = within(list).getByRole('link', { name: /Child Story 1/ });
    expect(link.getAttribute('href')).toBe('/work/epics/COM-1/stories/COM-1-1');
  });

  it('shows back to epics link', async () => {
    renderPage();
    const backLink = await screen.findByRole('link', { name: /Back to Epics/i });
    expect(backLink.getAttribute('href')).toBe('/work/epics');
  });

  it('shows loading state', () => {
    vi.stubGlobal('fetch', vi.fn().mockReturnValue(new Promise(() => {})));
    renderPage();
    expect(screen.getByRole('status')).toBeTruthy();
  });

  it('shows empty state when no child stories', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/po/issues/COM-1') && !url.endsWith('/po/issues')) {
          return Promise.resolve({
            ok: true,
            json: async () => mockEpic,
          });
        }
        return Promise.resolve({
          ok: true,
          json: async () => ({ items: [] }),
        });
      })
    );
    renderPage();
    expect(await screen.findByText('No child stories yet')).toBeTruthy();
  });
});
