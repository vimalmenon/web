import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getBacklog, type BacklogItem } from '../lib/helios';
import Epics from './Epics';

vi.mock('../lib/helios', () => ({ getBacklog: vi.fn() }));

afterEach(cleanup);
beforeEach(() => {
  vi.mocked(getBacklog).mockReset();
});

const recentIso = new Date(Date.now() - 2 * 86_400_000).toISOString();
const oldIso = '2020-01-01T00:00:00.000Z';

function makeItem(identifier: string, fields: Partial<BacklogItem> = {}): BacklogItem {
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
    created_at: recentIso,
    ...fields,
  };
}

const fixtures = [
  makeItem('COM-1', { title: 'Recent Done epic', state: 'Done', priority: 1 }),
  makeItem('COM-11', { parent: 'COM-1' }),
  makeItem('COM-2', { title: 'Recent In Progress epic', state: 'In Progress', priority: 2 }),
  makeItem('COM-21', { parent: 'COM-2' }),
  makeItem('COM-3', { title: 'Old Done epic', state: 'Done', priority: 3, created_at: oldIso }),
  makeItem('COM-31', { parent: 'COM-3' }),
  makeItem('COM-4', { title: 'Recent Backlog epic', state: 'Backlog', priority: 4 }),
  makeItem('COM-41', { parent: 'COM-4' }),
  makeItem('COM-111', { parent: 'COM-11' }),
];

function LocationProbe() {
  return <output aria-label="Current search">{useLocation().search}</output>;
}

function renderAt(path = '/stories/epics', items = fixtures) {
  vi.mocked(getBacklog).mockResolvedValueOnce(items);
  render(
    <MemoryRouter initialEntries={[path]}>
      <Epics />
      <LocationProbe />
    </MemoryRouter>
  );
}

const stateSelect = () => screen.getByRole('combobox', { name: 'State' });
const dateSelect = () => screen.getByRole('combobox', { name: 'Date range' });
const clearButton = () => screen.getByRole('button', { name: 'Clear filters' });
const currentSearch = () => screen.getByLabelText('Current search').textContent ?? '';
const firstEpic = () => screen.findByRole('button', { name: /^COM-1:/ });

function expectEpics(...identifiers: string[]) {
  const buttons = screen.queryAllByRole('button', { name: /^COM-\d+:/ });
  expect(buttons.map((button) => button.textContent?.split(':', 1)[0])).toEqual(identifiers);
}

it('renders responsive shared selects with available main-epic state options', async () => {
  renderAt();
  await firstEpic();

  const region = screen.getByRole('region', { name: 'Epic filters' });
  expect(region.querySelector('.grid')).toHaveClass(
    'grid-cols-1',
    'sm:grid-cols-2',
    'lg:grid-cols-3'
  );
  for (const select of [stateSelect(), dateSelect()]) {
    expect(select.tagName).toBe('SELECT');
    expect(select).toHaveClass('w-full', 'min-h-11');
  }
  expect(
    within(stateSelect())
      .getAllByRole('option')
      .map((option) => option.textContent)
  ).toEqual(['All', 'In Progress', 'Done', 'Backlog']);
  expect(
    within(dateSelect())
      .getAllByRole('option')
      .map((option) => option.textContent)
  ).toEqual(['All time', 'Last 7 days', 'Last 30 days', 'This quarter', 'Custom range']);
  expect(screen.getByText('Active filters: 0')).toBeVisible();
  expect(clearButton()).toBeVisible();
  expect(clearButton()).toBeDisabled();
});

it('filters by state and removes the state parameter when selecting All', async () => {
  renderAt();
  await firstEpic();

  fireEvent.change(stateSelect(), { target: { value: 'Done' } });
  expectEpics('COM-1', 'COM-3');
  expect(currentSearch()).toBe('?state=Done');

  fireEvent.change(stateSelect(), { target: { value: 'all' } });
  expectEpics('COM-1', 'COM-2', 'COM-3', 'COM-4');
  expect(currentSearch()).toBe('');
});

it('combines a relative date preset with state and counts both filters', async () => {
  renderAt();
  await firstEpic();

  fireEvent.change(stateSelect(), { target: { value: 'Done' } });
  fireEvent.change(dateSelect(), { target: { value: 'last7' } });

  expectEpics('COM-1');
  expect(currentSearch()).toBe('?state=Done&date=last7');
  expect(screen.getByText('Active filters: 2')).toBeVisible();
});

it('restores a custom range and state from the URL', async () => {
  const items = fixtures.map((item) => ({
    ...item,
    created_at: item.identifier === 'COM-3' ? '2026-11-30T00:00:00Z' : '2026-12-05T00:00:00Z',
  }));
  renderAt('/stories/epics?state=Done&date=custom&from=2026-12-01&to=2026-12-10', items);
  await firstEpic();

  expect(stateSelect()).toHaveValue('Done');
  expect(dateSelect()).toHaveValue('custom');
  expect(screen.getByLabelText('From')).toHaveValue('2026-12-01');
  expect(screen.getByLabelText('To')).toHaveValue('2026-12-10');
  expectEpics('COM-1');
  expect(screen.getByText('Active filters: 2')).toBeVisible();
});

it('stacks custom date inputs on mobile and removes their params on preset changes', async () => {
  renderAt();
  await firstEpic();

  fireEvent.change(dateSelect(), { target: { value: 'custom' } });
  const from = screen.getByLabelText('From');
  const to = screen.getByLabelText('To');
  const grid = from.closest('.grid');
  expect(grid).toHaveClass('grid-cols-1', 'sm:grid-cols-2');
  expect(grid).toContainElement(to);
  for (const input of [from, to]) {
    expect(input).toHaveAttribute('type', 'date');
    expect(input).toHaveClass('w-full');
  }

  fireEvent.change(from, { target: { value: '2026-12-01' } });
  fireEvent.change(to, { target: { value: '2026-12-10' } });
  expect(currentSearch()).toBe('?date=custom&from=2026-12-01&to=2026-12-10');
  expect(screen.getByText('Active filters: 1')).toBeVisible();

  fireEvent.change(dateSelect(), { target: { value: 'last30' } });
  expect(screen.queryByLabelText('From')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('To')).not.toBeInTheDocument();
  expect(currentSearch()).toBe('?date=last30');
});

it('treats unknown state and date params as All', async () => {
  renderAt('/stories/epics?state=BogusState&date=bogus&from=not-a-date&to=2026-99-99&keep=1');
  await firstEpic();

  expect(stateSelect()).toHaveValue('all');
  expect(dateSelect()).toHaveValue('all');
  expectEpics('COM-1', 'COM-2', 'COM-3', 'COM-4');
  expect(screen.getByText('Active filters: 0')).toBeVisible();
  expect(screen.queryByLabelText('From')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('To')).not.toBeInTheDocument();
});

it('normalizes aliased presets and keeps a known URL state even without matching epics', async () => {
  renderAt('/stories/epics?state=%20bLoCkEd%20&date=%20LAST-7-DAYS%20');

  expect(await screen.findByText('No epics match the current filters.')).toBeVisible();
  expect(stateSelect()).toHaveValue('Blocked');
  expect(dateSelect()).toHaveValue('last7');
});

it('ignores custom bounds that are not real calendar dates in date-only form', async () => {
  renderAt('/stories/epics?date=custom&from=2026-12-01T00:00:00Z&to=2026-02-30');
  await firstEpic();

  expect(screen.getByLabelText('From')).toHaveValue('');
  expect(screen.getByLabelText('To')).toHaveValue('');
  expectEpics('COM-1', 'COM-2', 'COM-3', 'COM-4');
});

it('clears filter params while preserving unrelated search params', async () => {
  renderAt('/stories/epics?state=Done&date=last7&keep=1');
  await firstEpic();

  expect(screen.getByText('Active filters: 2')).toBeVisible();
  expect(clearButton()).toBeEnabled();
  fireEvent.click(clearButton());

  expect(currentSearch()).toBe('?keep=1');
  expect(stateSelect()).toHaveValue('all');
  expect(dateSelect()).toHaveValue('all');
  expect(screen.getByText('Active filters: 0')).toBeVisible();
  expect(clearButton()).toBeDisabled();
  expectEpics('COM-1', 'COM-2', 'COM-3', 'COM-4');
});

it('collapses an expanded epic when either filter changes', async () => {
  renderAt();
  const epic = await firstEpic();

  for (const [select, value] of [
    [stateSelect(), 'Done'],
    [dateSelect(), 'last30'],
  ] as const) {
    fireEvent.click(epic);
    expect(epic).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Story COM-11')).toBeVisible();

    fireEvent.change(select, { target: { value } });
    expect(epic).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Story COM-11')).not.toBeInTheDocument();
  }
});

it('shows a filtered empty state and restores epics after clearing', async () => {
  renderAt(
    '/stories/epics',
    fixtures.map((item) => ({ ...item, created_at: oldIso }))
  );
  await firstEpic();

  fireEvent.change(stateSelect(), { target: { value: 'Done' } });
  fireEvent.change(dateSelect(), { target: { value: 'last7' } });
  expect(screen.getByText('No epics match the current filters.')).toBeVisible();
  expectEpics();

  fireEvent.click(clearButton());
  expect(screen.queryByText('No epics match the current filters.')).not.toBeInTheDocument();
  expectEpics('COM-1', 'COM-2', 'COM-3', 'COM-4');
});
