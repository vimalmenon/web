import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getMainStories } from '../lib/helios';
import StoryEpicsPage from './StoryEpicsPage';

vi.mock('../lib/helios', () => ({ getMainStories: vi.fn() }));

afterEach(cleanup);
beforeEach(() => {
  vi.mocked(getMainStories).mockReset();
});

function renderPage() {
  render(
    <MemoryRouter initialEntries={['/work/stories/epics']}>
      <StoryEpicsPage />
    </MemoryRouter>
  );
}

it('loads main stories on mount and disables refresh while loading', () => {
  vi.mocked(getMainStories).mockReturnValue(new Promise(() => {}));
  renderPage();
  expect(getMainStories).toHaveBeenCalledOnce();
  expect(screen.getByText('Loading')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Refresh' }).hasAttribute('disabled')).toBe(true);
});

it('shows the error and retries to an empty state', async () => {
  vi.mocked(getMainStories)
    .mockRejectedValueOnce(new Error('Unavailable'))
    .mockResolvedValueOnce([]);
  renderPage();
  const alert = within(await screen.findByRole('alert'));
  expect(alert.getByText('Could not load main stories.')).toBeTruthy();
  fireEvent.click(alert.getByRole('button', { name: 'Retry' }));
  expect(
    await screen.findByText(
      'No main stories with sub-stories yet. Group sub-stories under a main story from Create Story or Backlog intake.'
    )
  ).toBeTruthy();
  expect(getMainStories).toHaveBeenCalledTimes(2);
  expect(screen.queryByRole('alert')).toBeNull();
});

it('shows epic status, progress and sub-story links, and loads updates on refresh', async () => {
  vi.mocked(getMainStories)
    .mockResolvedValueOnce([
      {
        identifier: 'COM-1',
        title: 'First epic',
        started: true,
        total_children: 2,
        done_children: 1,
        children: [
          { identifier: 'COM-2', title: 'Finished work', state: 'Done', priority: 1 },
          { identifier: 'COM-3', title: 'Unresolved work', state: null, priority: null },
        ],
      },
      {
        identifier: 'COM-4',
        title: 'Second epic',
        started: false,
        total_children: 1,
        done_children: 0,
        children: [{ identifier: 'COM-5', title: 'Planned work', state: 'Todo', priority: 3 }],
      },
    ])
    .mockResolvedValueOnce([]);
  renderPage();
  const nav = within(screen.getByRole('navigation', { name: 'Story pages' }));
  expect(nav.getByRole('link', { name: 'Epics', current: 'page' })).toBeTruthy();
  expect(await screen.findByRole('heading', { name: 'COM-1: First epic' })).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'COM-4: Second epic' })).toBeTruthy();
  for (const text of [
    'Started',
    'Not started',
    '1 of 2 sub-stories done',
    '0 of 1 sub-stories done',
    'Done',
    'Todo',
    'No state',
  ]) {
    expect(screen.getByText(text)).toBeTruthy();
  }
  expect(screen.getByRole('link', { name: 'COM-2: Finished work' }).getAttribute('href')).toBe(
    '/work/stories/epics/COM-2'
  );
  expect(
    screen
      .getAllByRole('link', { name: 'Manage in Backlog' })
      .map((link) => link.getAttribute('href'))
  ).toEqual(['/stories/backlog', '/stories/backlog']);
  fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
  expect(await screen.findByText(/^No main stories/)).toBeTruthy();
  expect(getMainStories).toHaveBeenCalledTimes(2);
});

it('shows Done instead of Not started when every sub-story is done', async () => {
  vi.mocked(getMainStories).mockResolvedValueOnce([
    {
      identifier: 'COM-9',
      title: 'Finished epic',
      started: false,
      total_children: 2,
      done_children: 2,
      children: [
        { identifier: 'COM-10', title: 'First done story', state: 'Done', priority: 1 },
        { identifier: 'COM-11', title: 'Second done story', state: 'Done', priority: 2 },
      ],
    },
  ]);
  renderPage();
  const heading = await screen.findByRole('heading', { name: 'COM-9: Finished epic' });
  const card = heading.closest('li') as HTMLElement;
  const statusBadge = within(card).getAllByText('Done')[0];
  expect(statusBadge.className).toContain('text-badge-success');
  expect(within(card).getAllByText('Done')).toHaveLength(3);
  expect(within(card).queryByText('Not started')).toBeNull();
  expect(within(card).getByText('2 of 2 sub-stories done')).toBeTruthy();
});
