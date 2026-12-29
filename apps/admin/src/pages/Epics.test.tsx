import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getBacklog } from '../lib/helios';
import type { BacklogItem } from '../lib/helios';
import { STORY_STATE } from '../lib/po';
import { datePickerDisplay } from '../test/datePicker';
import { chooseSelectOption } from '../test/select';
import Epics from './Epics';

vi.mock('../lib/helios', () => ({ getBacklog: vi.fn() }));

afterEach(cleanup);
beforeEach(() => {
  vi.mocked(getBacklog).mockReset();
});

type TestItem = BacklogItem & {
  derived?: boolean;
  is_derived?: boolean;
  derived_from?: string | null;
};

function makeItem(identifier: string, fields: Partial<TestItem> = {}): TestItem {
  return {
    identifier,
    title: `Story ${identifier}`,
    state: 'Todo',
    priority: 2,
    assignee: null,
    parent: null,
    url: null,
    description: null,
    labels: [],
    ...fields,
  };
}

const mainEpic = makeItem('COM-1', { title: 'First epic', state: 'In Progress', priority: 1 });
const otherEpic = makeItem('COM-3', { title: 'Second epic', state: 'Done', priority: 3 });
const child = makeItem('COM-2', {
  title: 'Child story',
  state: 'Todo',
  priority: 2,
  parent: 'COM-1',
});
const otherChild = makeItem('COM-8', {
  title: 'Second child',
  state: 'Done',
  priority: 3,
  parent: 'COM-3',
});
const derivedByParent = makeItem('COM-4', {
  title: 'Derived epic by parent',
  parent: 'COM-1',
});
const derivedChild = makeItem('COM-5', { title: 'Derived child', parent: 'COM-4' });
const derivedByFlag = makeItem('COM-6', { title: 'Derived epic by flag', derived: true });
const derivedFlagChild = makeItem('COM-7', { title: 'Derived flag child', parent: 'COM-6' });

const recentIso = new Date(Date.now() - 2 * 86_400_000).toISOString();
const oldIso = '2020-01-01T00:00:00.000Z';
const filteredItems = [
  makeItem('COM-101', {
    title: 'Recent done epic',
    state: 'Done',
    priority: 1,
    created_at: recentIso,
  }),
  makeItem('COM-111', { parent: 'COM-101', created_at: recentIso }),
  makeItem('COM-102', {
    title: 'Old done epic',
    state: 'Done',
    priority: 2,
    created_at: oldIso,
  }),
  makeItem('COM-112', { parent: 'COM-102', created_at: oldIso }),
  makeItem('COM-103', {
    title: 'Recent active epic',
    state: 'In Progress',
    priority: 3,
    created_at: recentIso,
  }),
  makeItem('COM-113', { parent: 'COM-103', created_at: recentIso }),
];
const epicButtons = () =>
  screen
    .queryAllByRole('button', { name: /^COM-\d+:/ })
    .map((button) => button.textContent?.split(':', 1)[0]);

function LocationProbe() {
  return <output aria-label="Current path">{useLocation().pathname}</output>;
}

function SearchProbe() {
  return <output aria-label="Current search">{useLocation().search}</output>;
}
function currentSearch() {
  return screen.getByLabelText('Current search').textContent;
}

function renderPage(path = '/stories/epics', openFilters = true) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Epics />
      <LocationProbe />
      <SearchProbe />
    </MemoryRouter>
  );
  if (openFilters) {
    const buttons = screen.getAllByRole('button', { name: /^Filters/ });
    const desktopButton = buttons.find((btn) => btn.hasAttribute('aria-controls'));
    if (desktopButton) fireEvent.click(desktopButton);
  }
}

it('renders only main epics as collapsed disclosure buttons', async () => {
  vi.mocked(getBacklog).mockResolvedValueOnce([
    mainEpic,
    child,
    otherChild,
    derivedByParent,
    derivedChild,
    derivedByFlag,
    derivedFlagChild,
    otherEpic,
  ]);
  renderPage();

  const first = await screen.findByRole('button', { name: /COM-1: First epic/ });
  const second = screen.getByRole('button', { name: /COM-3: Second epic/ });
  for (const [button, identifier] of [
    [first, 'COM-1'],
    [second, 'COM-3'],
  ] as const) {
    expect(button.tagName).toBe('BUTTON');
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveAttribute('aria-controls', `epic-region-${identifier}`);
    expect(button).toHaveClass('min-h-11', 'w-full', 'focus-visible:outline-2');
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  }
  const derivedByParentText = screen.queryByText(/Derived epic by parent/);
  const derivedByFlagText = screen.queryByText(/Derived epic by flag/);
  const childStoryText = screen.queryByText('Child story');
  if (derivedByParentText) expect(derivedByParentText).not.toBeVisible();
  if (derivedByFlagText) expect(derivedByFlagText).not.toBeVisible();
  if (childStoryText) expect(childStoryText).not.toBeVisible();
});

it('expands and collapses sub-stories in place without navigating', async () => {
  vi.mocked(getBacklog).mockResolvedValueOnce([mainEpic, child]);
  renderPage();
  const button = await screen.findByRole('button', { name: /COM-1: First epic/ });
  const path = screen.getByLabelText('Current path');

  fireEvent.click(button);
  expect(button).toHaveAttribute('aria-expanded', 'true');
  expect(button.querySelector('svg')).toHaveClass('rotate-90');
  const row = screen.getByText('Child story').closest('li');
  expect(row).toHaveClass('min-w-0', 'break-words');
  expect(row).toContainElement(screen.getByText('COM-2'));
  expect(row).toContainElement(screen.getByText('Todo'));
  const list = row?.parentElement;
  expect(list?.tagName).toBe('UL');
  expect(list).toHaveClass('ml-4', 'border-l', 'pl-3', 'min-w-0');
  const region = list?.parentElement?.parentElement;
  expect(region).toHaveAttribute('id', button.getAttribute('aria-controls'));
  expect(region).toHaveStyle({ gridTemplateRows: '1fr', opacity: '1' });
  expect(path).toHaveTextContent('/stories/epics');

  fireEvent.click(button);
  expect(button).toHaveAttribute('aria-expanded', 'false');
  expect(button.querySelector('svg')).not.toHaveClass('rotate-90');
  expect(region).toHaveStyle({ gridTemplateRows: '0fr' });
  expect(path).toHaveTextContent('/stories/epics');
});

it('derives main epics and sub-stories from the lean /po/backlog payload', async () => {
  const leanFields = {
    labels: ['profile:admin'],
    created_at: recentIso,
    created_by: null,
    started_at: null,
    completed_at: null,
    grooming_started_at: null,
    grooming_completed_at: null,
    assignee: null,
    url: null,
  };
  const children = [
    ['COM-6758', 'Add pure epic list helpers', 'Done', 1],
    ['COM-6759', 'Render only main epics', 'Done', 1],
    ['COM-6760', 'Add state and date filter bar', 'In Progress', 2],
    ['COM-6761', 'Add explicit loading, empty and error states', 'Ready', 2],
    ['COM-6762', 'Add Epics screen component tests', 'Ready', 3],
  ] as const;
  vi.mocked(getBacklog).mockResolvedValueOnce([
    {
      ...leanFields,
      identifier: 'COM-6682',
      title: 'Admin Epics screen',
      state: 'Grooming',
      priority: 1,
      parent: null,
    },
    ...children.map(([identifier, title, state, priority]) => ({
      ...leanFields,
      identifier,
      title,
      state,
      priority,
      parent: 'COM-6682',
    })),
  ]);
  renderPage();

  const button = await screen.findByRole('button', { name: /COM-6682: Admin Epics screen/ });
  expect(button).toHaveAttribute('aria-expanded', 'false');
  for (const [identifier, title] of children) {
    expect(screen.queryByText(title)).not.toBeVisible();
    expect(screen.queryByText(identifier)).not.toBeVisible();
  }

  fireEvent.click(button);
  expect(button).toHaveAttribute('aria-expanded', 'true');
  for (const [identifier, title] of children) {
    const titleElement = screen.getByText(title);
    const identifierElement = screen.getByText(identifier);
    expect(titleElement).toBeVisible();
    expect(identifierElement).toBeVisible();
    expect(titleElement.closest('li')).toContainElement(identifierElement);
  }
  expect(epicButtons()).toEqual(['COM-6682']);
});

it('unwraps a FastAPI ListResponse items payload', async () => {
  vi.mocked(getBacklog).mockResolvedValueOnce({ items: [mainEpic, child] } as never);
  renderPage();

  expect(await screen.findByRole('button', { name: /COM-1: First epic/ })).toBeInTheDocument();
});

it('shows loading and disables refresh while the request is pending', () => {
  vi.mocked(getBacklog).mockReturnValueOnce(new Promise(() => {}));
  renderPage();

  expect(getBacklog).toHaveBeenCalledOnce();
  expect(screen.getByText('Loading')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Refresh' })).toBeDisabled();
});

it('retries an error to the empty state, then loads epics on refresh', async () => {
  vi.mocked(getBacklog)
    .mockRejectedValueOnce(new Error('Unavailable'))
    .mockResolvedValueOnce([derivedByFlag, derivedFlagChild])
    .mockResolvedValueOnce([mainEpic, child]);
  renderPage();

  const alert = within(await screen.findByRole('alert'));
  expect(alert.getByText('Could not load main stories.')).toBeInTheDocument();
  fireEvent.click(alert.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByText(/^No main stories with sub-stories yet/)).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();

  const refresh = screen.getByRole('button', { name: 'Refresh' });
  await waitFor(() => expect(refresh).toBeEnabled());
  fireEvent.click(refresh);
  expect(await screen.findByRole('button', { name: /COM-1: First epic/ })).toBeInTheDocument();
  expect(getBacklog).toHaveBeenCalledTimes(3);
});

it('shows the empty state when only derived epics exist', async () => {
  vi.mocked(getBacklog).mockResolvedValueOnce([derivedByFlag, derivedFlagChild]);
  renderPage();

  expect(await screen.findByText(/^No main stories with sub-stories yet/)).toBeInTheDocument();
  expect(epicButtons()).toEqual([]);
});

it('composes state and date filters on the epics list', async () => {
  vi.mocked(getBacklog).mockResolvedValueOnce(filteredItems);
  renderPage();
  await screen.findByRole('button', { name: /^COM-101:/ });

  const state = screen.getByRole('combobox', { name: 'State' });
  const date = screen.getByRole('combobox', { name: 'Date range' });
  const search = screen.getByLabelText('Current search');
  expect(epicButtons()).toEqual(['COM-101', 'COM-102', 'COM-103']);

  await chooseSelectOption(state, 'Done');
  expect(epicButtons()).toEqual(['COM-101', 'COM-102']);
  expect(screen.getByText('Active filters: 1')).toBeInTheDocument();

  await chooseSelectOption(date, 'Last 7 days');
  expect(epicButtons()).toEqual(['COM-101']);
  expect(screen.getByText('Active filters: 2')).toBeInTheDocument();
  expect(search.textContent).toBe('?state=Done&date=last7');

  await chooseSelectOption(state, 'All');
  expect(epicButtons()).toEqual(['COM-101', 'COM-103']);
  expect(screen.getByText('Active filters: 1')).toBeInTheDocument();

  await chooseSelectOption(date, 'All time');
  expect(epicButtons()).toEqual(['COM-101', 'COM-102', 'COM-103']);
  expect(screen.getByText('Active filters: 0')).toBeInTheDocument();
  expect(search.textContent).toBe('');
});

it('round-trips state and custom date params through the URL', async () => {
  const customItems = [
    makeItem('COM-201', {
      title: 'In range done epic',
      state: 'Done',
      created_at: '2026-12-05T00:00:00Z',
    }),
    makeItem('COM-211', { parent: 'COM-201', created_at: '2026-12-05T00:00:00Z' }),
    makeItem('COM-202', {
      title: 'In range active epic',
      state: 'In Progress',
      created_at: '2026-12-05T00:00:00Z',
    }),
    makeItem('COM-212', { parent: 'COM-202', created_at: '2026-12-05T00:00:00Z' }),
    makeItem('COM-203', {
      title: 'Out of range done epic',
      state: 'Done',
      created_at: '2026-11-30T00:00:00Z',
    }),
    makeItem('COM-213', { parent: 'COM-203', created_at: '2026-11-30T00:00:00Z' }),
  ];
  vi.mocked(getBacklog).mockResolvedValueOnce(customItems);
  renderPage('/stories/epics?state=Done&date=custom&from=2026-12-01&to=2026-12-10');
  await screen.findByRole('button', { name: /^COM-201:/ });

  const state = screen.getByRole('combobox', { name: 'State' });
  const date = screen.getByRole('combobox', { name: 'Date range' });
  const search = screen.getByLabelText('Current search');
  expect(state).toHaveTextContent('Done');
  expect(date).toHaveTextContent('Custom range');
  expect(screen.getByRole('button', { name: 'From' })).toHaveTextContent(
    datePickerDisplay('2026-12-01')
  );
  expect(screen.getByRole('button', { name: 'To' })).toHaveTextContent(
    datePickerDisplay('2026-12-10')
  );
  expect(epicButtons()).toEqual(['COM-201']);
  expect(screen.getByText('Active filters: 2')).toBeInTheDocument();

  await chooseSelectOption(state, 'All');
  expect(search.textContent).toBe('?date=custom&from=2026-12-01&to=2026-12-10');
  expect(epicButtons()).toEqual(['COM-201', 'COM-202']);

  await chooseSelectOption(date, 'Last 30 days');
  expect(screen.queryByLabelText('From')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('To')).not.toBeInTheDocument();
  expect(search.textContent).toBe('?date=last30');
});

it('shows a filtered empty state and restores epics after clearing filters', async () => {
  vi.mocked(getBacklog).mockResolvedValueOnce(
    filteredItems.map((item) => ({ ...item, created_at: oldIso }))
  );
  renderPage();
  await screen.findByRole('button', { name: /^COM-101:/ });

  await chooseSelectOption(screen.getByRole('combobox', { name: 'State' }), 'Done');
  await chooseSelectOption(screen.getByRole('combobox', { name: 'Date range' }), 'Last 7 days');
  expect(screen.getByText('No epics match the current filters.')).toBeInTheDocument();
  expect(epicButtons()).toEqual([]);

  fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
  expect(screen.queryByText('No epics match the current filters.')).not.toBeInTheDocument();
  expect(epicButtons()).toEqual(['COM-101', 'COM-102', 'COM-103']);
  expect(screen.getByText('Active filters: 0')).toBeInTheDocument();
});

it('shows four hidden skeleton rows and keeps the result count quiet while loading', () => {
  vi.mocked(getBacklog).mockReturnValueOnce(new Promise(() => {}));
  renderPage();

  const loading = screen.getByRole('status', { name: 'Loading' });
  expect(loading).toContainElement(screen.getByText('Loading'));
  expect(loading.querySelectorAll(':scope > [aria-hidden="true"]')).toHaveLength(4);
  const refresh = screen.getByRole('button', { name: 'Refresh' });
  expect(refresh).toBeDisabled();
  expect(refresh).toHaveAttribute('aria-busy', 'true');
  expect(screen.queryByText(/^Showing /)).not.toBeInTheDocument();
});

it('shows the backlog empty note without a clear action even with an active filter', async () => {
  vi.mocked(getBacklog).mockResolvedValueOnce([mainEpic]);
  renderPage('/stories/epics?state=Done');

  expect(await screen.findByText(/^No main stories with sub-stories yet/)).toHaveAttribute(
    'role',
    'status'
  );
  expect(screen.getByText('Active filters: 1')).toBeInTheDocument();
  expect(screen.getByText('Showing 0 of 0 epics')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
});

it('clears filters from the no-match status without removing the source query', async () => {
  vi.mocked(getBacklog).mockResolvedValueOnce([mainEpic, child, otherEpic, otherChild]);
  renderPage('/stories/epics?source=backlog&state=Blocked');

  const note = await screen.findByText('No epics match the current filters.');
  expect(note).toHaveAttribute('role', 'status');
  const count = screen.getByText('Showing 0 of 2 epics');
  expect(count).toHaveAttribute('role', 'status');
  expect(count).toHaveAttribute('aria-live', 'polite');
  expect(count).toHaveAttribute('aria-atomic', 'true');

  fireEvent.click(within(note).getByRole('button', { name: 'Clear filters' }));
  expect(screen.getByText('Showing 2 of 2 epics')).toBeInTheDocument();
  expect(screen.getByLabelText('Current search')).toHaveTextContent(/^\?source=backlog$/);
  expect(screen.getByText('Active filters: 0')).toBeInTheDocument();
});

it('politely announces the result and active filter counts on an unfiltered load', async () => {
  vi.mocked(getBacklog).mockResolvedValueOnce([mainEpic, child, otherEpic, otherChild]);
  renderPage();

  const count = await screen.findByText('Showing 2 of 2 epics');
  expect(count).toHaveAttribute('role', 'status');
  expect(count).toHaveAttribute('aria-live', 'polite');
  expect(count).toHaveAttribute('aria-atomic', 'true');
  expect(screen.getByText('Active filters: 0')).toHaveAttribute('aria-live', 'polite');
});

it('announces the epic result count politely and updates it on filter changes', async () => {
  vi.mocked(getBacklog).mockResolvedValueOnce([mainEpic, child, otherEpic, otherChild]);
  renderPage();

  const announcement = await screen.findByTestId('epics-result-announcement');
  expect(announcement).toHaveAttribute('aria-live', 'polite');
  expect(announcement).toHaveAttribute('aria-atomic', 'true');
  expect(announcement).toHaveTextContent('2 epics found');

  await chooseSelectOption(screen.getByRole('combobox', { name: 'State' }), 'Done');

  await waitFor(() => {
    expect(screen.getByTestId('epics-result-announcement')).toHaveTextContent(
      '1 epic found with 1 active filter'
    );
  });
});

it('exposes the loading skeleton as a polite status while backlog loads', () => {
  vi.mocked(getBacklog).mockReturnValueOnce(new Promise(() => undefined));
  renderPage();

  const loading = screen.getByRole('status', { name: 'Loading' });
  expect(loading).toHaveAttribute('aria-live', 'polite');
  expect(loading).toHaveAttribute('aria-busy', 'true');
});

it('persists expanded state in URL params and restores on reload', async () => {
  vi.mocked(getBacklog).mockResolvedValueOnce([mainEpic, child, otherEpic, otherChild]);
  renderPage();
  const first = await screen.findByRole('button', { name: /COM-1: First epic/ });
  const second = screen.getByRole('button', { name: /COM-3: Second epic/ });

  fireEvent.click(first);
  expect(currentSearch()).toBe('?expanded=COM-1');
  expect(first).toHaveAttribute('aria-expanded', 'true');

  fireEvent.click(second);
  expect(currentSearch()).toBe('?expanded=COM-1%2CCOM-3');
  expect(second).toHaveAttribute('aria-expanded', 'true');

  fireEvent.click(first);
  expect(currentSearch()).toBe('?expanded=COM-3');
  expect(first).toHaveAttribute('aria-expanded', 'false');
  expect(second).toHaveAttribute('aria-expanded', 'true');

  fireEvent.click(second);
  expect(currentSearch()).toBe('');
  expect(second).toHaveAttribute('aria-expanded', 'false');
});

it('restores expanded state from URL on initial render', async () => {
  vi.mocked(getBacklog).mockResolvedValueOnce([mainEpic, child, otherEpic, otherChild]);
  renderPage('/stories/epics?expanded=COM-1', false);
  const first = await screen.findByRole('button', { name: /COM-1: First epic/ });
  await vi.waitFor(() => {
    expect(first).toHaveAttribute('aria-expanded', 'true');
  });
  const second = screen.getByRole('button', { name: /COM-3: Second epic/ });
  expect(second).toHaveAttribute('aria-expanded', 'false');
  expect(screen.getByText('Child story')).toBeVisible();
});

it('clears expanded state from URL when filters change', async () => {
  vi.mocked(getBacklog).mockResolvedValueOnce([mainEpic, child, otherEpic, otherChild]);
  renderPage('/stories/epics?expanded=COM-1', false);
  const first = await screen.findByRole('button', { name: /COM-1: First epic/ });
  await vi.waitFor(() => {
    expect(first).toHaveAttribute('aria-expanded', 'true');
  });
  expect(currentSearch()).toBe('?expanded=COM-1');

  const buttons = screen.getAllByRole('button', { name: /^Filters/ });
  const desktopButton = buttons.find((btn) => btn.hasAttribute('aria-controls'));
  if (desktopButton) fireEvent.click(desktopButton);
  await chooseSelectOption(screen.getByRole('combobox', { name: 'State' }), STORY_STATE.DONE);
  expect(currentSearch()).toBe('?state=Done');
  // COM-1 is filtered out (state=In Progress), COM-3 is visible (state=Done) but not expanded
  const second = await screen.findByRole('button', { name: /COM-3: Second epic/ });
  expect(second).toHaveAttribute('aria-expanded', 'false');
});
