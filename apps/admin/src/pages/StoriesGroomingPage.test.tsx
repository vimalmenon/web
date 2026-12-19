import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { BacklogItem } from '../lib/helios';
import { StoriesGroomingPage } from './StoriesGroomingPage';

const state = {
  backlog: [] as BacklogItem[],
  loadingBacklog: false,
  backlogLoadError: false,
  error: false,
  refreshBacklog: vi.fn(),
};

vi.mock('../context/ProductOwnerDataContext', () => ({ useProductOwnerData: () => state }));

vi.mock('../lib/helios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/helios')>();
  return { ...actual, getGroomingStatus: vi.fn().mockResolvedValue(null) };
});

afterEach(cleanup);
beforeEach(() => {
  state.backlog = [];
  state.loadingBacklog = false;
  state.backlogLoadError = false;
  state.error = false;
  state.refreshBacklog.mockReset();
});

function story(
  identifier: string,
  state: BacklogItem['state'],
  title = `Story ${identifier}`,
  overrides: Partial<BacklogItem> = {}
): BacklogItem {
  return {
    identifier,
    title,
    state,
    priority: null,
    assignee: null,
    parent: null,
    url: null,
    description: null,
    labels: [],
    ...overrides,
  };
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/stories/grooming']}>
      <StoriesGroomingPage />
    </MemoryRouter>
  );
}

it('lists only stories in Grooming and announces the count once', () => {
  state.backlog = [
    story('COM-G1', 'Grooming'),
    story('COM-T1', 'Todo'),
    story('COM-P1', 'In Progress'),
    story('COM-N1', null),
    story('COM-G2', 'Grooming'),
  ];
  renderPage();

  expect(screen.getByText('Story COM-G1')).toBeTruthy();
  expect(screen.getByText('Story COM-G2')).toBeTruthy();
  expect(screen.queryByText('Story COM-T1')).toBeNull();
  expect(screen.queryByText('Story COM-P1')).toBeNull();
  expect(screen.queryByText('Story COM-N1')).toBeNull();
  const count = screen.getByText('2 stories in Grooming');
  expect(count.tagName).toBe('P');
  expect(count.getAttribute('aria-live')).toBe('polite');
});

it('uses a singular count for one story', () => {
  state.backlog = [story('COM-G1', 'Grooming')];
  renderPage();

  expect(screen.getByText('1 story in Grooming')).toBeTruthy();
});

it('shows a zero count and empty note when no stories are in Grooming', () => {
  state.backlog = [story('COM-T1', 'Todo')];
  renderPage();

  expect(screen.getByText('0 stories in Grooming')).toBeTruthy();
  expect(screen.getByRole('status', { name: '' }).textContent).toBe(
    'No stories awaiting grooming right now.'
  );
  expect(screen.queryAllByRole('listitem')).toHaveLength(0);
});

it('uses a mobile-first grid without fixed widths or truncation', () => {
  state.backlog = [story('COM-G1', 'Grooming')];
  const { container } = renderPage();

  expect(screen.getByRole('list').className).toBe(
    'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3'
  );
  const classes = Array.from(container.querySelectorAll('*')).flatMap((element) =>
    Array.from(element.classList)
  );
  expect(classes.filter((className) => /(?:^|[^-])(?:w|min-w)-\[\d/.test(className))).toEqual([]);
  expect(classes).not.toContain('grid-cols-2');
  expect(classes).not.toContain('grid-cols-3');
  expect(classes).not.toContain('truncate');
  expect(classes).not.toContain('whitespace-nowrap');
});

it('renders a linked StoryRow with a wrapping title, one text badge, and grooming timestamps', () => {
  const title = 'GroomingStoryWithALongUnbrokenTitle';
  state.backlog = [
    story('COM-G1', 'Grooming', title, {
      grooming_started_at: '2026-12-17T00:00:00Z',
      grooming_completed_at: '2026-12-18T00:00:00Z',
    }),
  ];
  renderPage();

  const item = screen.getByRole('listitem');
  const row = within(item);
  const link = row.getByRole('link', { name: /COM-G1.*GroomingStoryWithALongUnbrokenTitle/ });
  expect(link.getAttribute('href')).toBe('/stories/COM-G1');
  expect(within(link).getByText('COM-G1')).toBeTruthy();
  expect(within(link).getByText(title, { selector: 'span' }).classList).toContain('break-words');
  const badge = row.getByText('Grooming', { exact: true });
  expect(badge.classList).toContain('rounded-full');
  expect(badge.classList).toContain('shrink-0');
  expect(badge.parentElement?.classList).toContain('shrink-0');
  expect(row.getByText(/Grooming started/)).toBeTruthy();
  expect(row.getByText(/Grooming completed/)).toBeTruthy();
  expect(
    Array.from(
      item.querySelectorAll(
        'a, button, input, select, textarea, summary, [tabindex], [contenteditable], [role="button"], [role="link"]'
      )
    )
  ).toEqual([link]);
});

it('shows a loading skeleton while the backlog is empty', () => {
  state.loadingBacklog = true;
  renderPage();

  expect(screen.getByRole('status', { name: 'Loading' })).toBeTruthy();
  expect(screen.getByText('0 stories in Grooming')).toBeTruthy();
  expect(screen.queryByText('No stories awaiting grooming right now.')).toBeNull();
});

it('shows the backlog error ahead of loading and retries on request', () => {
  state.backlogLoadError = true;
  state.loadingBacklog = true;
  renderPage();

  const alert = within(screen.getByRole('alert'));
  expect(alert.getByText('Could not load the backlog.')).toBeTruthy();
  expect(screen.queryByRole('status', { name: 'Loading' })).toBeNull();
  expect(screen.getByText('0 stories in Grooming')).toBeTruthy();
  fireEvent.click(alert.getByRole('button', { name: 'Retry' }));
  expect(state.refreshBacklog).toHaveBeenCalledOnce();
});
