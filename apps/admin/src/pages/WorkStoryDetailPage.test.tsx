import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import WorkStoryDetailPage from './WorkStoryDetailPage';

afterEach(cleanup);

const mockEpic = {
  identifier: 'COM-1',
  title: 'Parent Epic',
  state: 'In Progress',
  priority: 2,
  labels: ['epic'],
};

const mockStory = {
  identifier: 'COM-1-1',
  title: 'Test Story',
  description: 'Story description',
  state: 'Ready',
  priority: 3,
  labels: ['frontend', 'ux'],
  parent: 'COM-1',
  acceptance_criteria: 'Story AC',
};

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation((url: string) => {
      if (url.includes('/po/issues/COM-1-1')) {
        return Promise.resolve({
          ok: true,
          json: async () => mockStory,
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => mockEpic,
      });
    })
  );
});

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
  it('renders the story title as heading', async () => {
    renderPage();
    expect(
      await screen.findByRole('heading', { name: 'Test Story', level: 1 })
    ).toBeTruthy();
  });

  it('renders breadcrumb navigation', async () => {
    renderPage();
    expect(
      await screen.findByRole('navigation', { name: 'Breadcrumb' })
    ).toBeTruthy();
  });

  it('renders the description section', async () => {
    renderPage();
    expect(
      await screen.findByRole('heading', { name: /Description/, level: 2 })
    ).toBeTruthy();
    expect(await screen.findByText('Story description')).toBeTruthy();
  });

  it('renders the acceptance criteria section', async () => {
    renderPage();
    expect(
      await screen.findByRole('heading', { name: /Acceptance Criteria/, level: 2 })
    ).toBeTruthy();
    expect(await screen.findByText('Story AC')).toBeTruthy();
  });

  it('renders story details with parent epic link', async () => {
    renderPage();
    expect(
      await screen.findByRole('heading', { name: /Story Details/, level: 2 })
    ).toBeTruthy();
    // The parent link appears in both breadcrumb and details; use getAllByRole
    const parentLinks = await screen.findAllByRole('link', { name: 'Parent Epic' });
    expect(parentLinks.length).toBeGreaterThanOrEqual(1);
    expect(parentLinks[0].getAttribute('href')).toBe('/work/epics/COM-1');
  });

  it('renders labels as badges', async () => {
    renderPage();
    expect(await screen.findByText('frontend')).toBeTruthy();
    expect(await screen.findByText('ux')).toBeTruthy();
  });

  it('shows back to epic link', async () => {
    renderPage();
    const backLink = await screen.findByRole('link', { name: /Back to Epic/i });
    expect(backLink.getAttribute('href')).toBe('/work/epics/COM-1');
  });

  it('shows loading state', () => {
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
