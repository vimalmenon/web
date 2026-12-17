import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { BacklogItem } from '../lib/helios';
import StoryQaReviewQueuePage from './StoryQaReviewQueuePage';

const state = {
  backlog: [] as BacklogItem[],
  loadingBacklog: false,
  backlogLoadError: false,
  error: false,
  refreshBacklog: vi.fn(),
};

vi.mock('../context/ProductOwnerDataContext', () => ({ useProductOwnerData: () => state }));
vi.mock('../lib/storyFeatures', () => ({
  useStoryFeatures: () => ({ featureFor: (id: string) => (id === 'COM-2' ? 'Reporting' : null) }),
}));

afterEach(cleanup);
beforeEach(() => {
  state.backlog = [];
  state.loadingBacklog = false;
  state.backlogLoadError = false;
  state.error = false;
  state.refreshBacklog.mockReset();
});

function DetailProbe() {
  return <h2>Specs for {useParams().identifier}</h2>;
}

function renderPage() {
  render(
    <MemoryRouter initialEntries={['/stories/qa-review']}>
      <Routes>
        <Route path="/stories/qa-review" element={<StoryQaReviewQueuePage />} />
        <Route path="/stories/:identifier" element={<DetailProbe />} />
      </Routes>
    </MemoryRouter>
  );
}

function item(identifier: string, overrides: Partial<BacklogItem> = {}): BacklogItem {
  return {
    identifier,
    title: `Story ${identifier}`,
    state: 'In Review',
    priority: 1,
    assignee: null,
    parent: null,
    url: null,
    description: null,
    labels: [],
    ...overrides,
  };
}

it('shows a skeleton and disables refresh during the initial load', () => {
  state.loadingBacklog = true;
  renderPage();
  expect(screen.getByText('Loading')).toBeTruthy();
  const refresh = screen.getByRole('button', { name: 'Refresh' });
  expect(state.refreshBacklog).toHaveBeenCalledOnce();
  expect(refresh.getAttribute('aria-busy')).toBe('true');
  expect(refresh.hasAttribute('disabled')).toBe(true);
});

it('exposes the backlog error and retries from the notice', () => {
  state.backlogLoadError = true;
  renderPage();
  const alert = within(screen.getByRole('alert'));
  expect(alert.getByText('Could not load the backlog.')).toBeTruthy();
  expect(screen.queryByText('No stories are awaiting QA review.')).toBeNull();
  fireEvent.click(alert.getByRole('button', { name: 'Retry' }));
  expect(state.refreshBacklog).toHaveBeenCalledTimes(2);
});

it('shows an empty state when no stories are awaiting review and offers refresh', () => {
  state.backlog = [item('COM-8', { state: 'Done' })];
  state.backlogLoadError = true;
  renderPage();
  expect(screen.getByText('No stories are awaiting QA review.')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
  expect(state.refreshBacklog).toHaveBeenCalledTimes(2);
});

it('ranks only In Review stories by priority then identifier and links to their specs', () => {
  state.backlog = [
    item('COM-1', { priority: null }),
    item('COM-4'),
    item('COM-2', { parent: 'COM-10', created_by: 'Elara', assignee: 'Maya' }),
    item('COM-3', { priority: 2 }),
    item('COM-5', { state: 'In Progress' }),
  ];
  state.error = true;
  renderPage();
  expect(screen.getByRole('alert').textContent).toContain('A Backlog action failed.');
  const nav = within(screen.getByRole('navigation', { name: 'Story pages' }));
  expect(nav.getByRole('link', { name: 'QA Review', current: 'page' })).toBeTruthy();
  const rows = screen.getAllByRole('listitem');
  expect(rows.map((row) => row.querySelector('p')?.textContent)).toEqual([
    'COM-2 — Story COM-2',
    'COM-4 — Story COM-4',
    'COM-3 — Story COM-3',
    'COM-1 — Story COM-1',
  ]);
  const first = within(rows[0]);
  for (const text of ['In Review', 'Urgent', 'epic COM-10', 'Created by Elara', 'Assignee: Maya']) {
    expect(first.getByText(text)).toBeTruthy();
  }
  expect(first.getByText('Reporting')).toBeTruthy();
  expect(within(rows[1]).getByText('Uncategorised')).toBeTruthy();
  expect(first.getByRole('link', { name: 'Review in Backlog' }).getAttribute('href')).toBe(
    '/stories/backlog?story=COM-2'
  );
  const specs = first.getByRole('link', { name: 'View specs' });
  expect(specs.getAttribute('href')).toBe('/stories/COM-2');
  fireEvent.click(specs);
  expect(screen.getByRole('heading', { name: 'Specs for COM-2' })).toBeTruthy();
});
