import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { localIsoDate } from '../lib/burndownWindow';
import { getBacklog, type BacklogItem } from '../lib/helios';
import { chooseDatePickerDay, datePickerDisplay } from '../test/datePicker';
import { chooseSelectOption } from '../test/select';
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

function renderAt(path = '/stories/epics', items = fixtures, openFilters = true) {
  vi.mocked(getBacklog).mockResolvedValueOnce(items);
  render(
    <MemoryRouter initialEntries={[path]}>
      <Epics />
      <LocationProbe />
    </MemoryRouter>
  );
  if (openFilters) {
    const buttons = screen.getAllByRole('button', { name: /^Filters/ });
    const desktopButton = buttons.find((btn) => btn.hasAttribute('aria-controls'));
    if (desktopButton) fireEvent.click(desktopButton);
  }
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

it('renders a mobile filter dialog button and a desktop inline filter toggle', async () => {
  renderAt('/stories/epics', fixtures, false);
  await firstEpic();

  // Mobile: Dialog trigger button (hidden on md+)
  const mobileButton = screen.getByRole('button', { name: /^Filters \(0 active\)$/ });
  expect(mobileButton).toHaveClass('md:hidden');
  expect(mobileButton).toHaveClass('min-h-11');

  // Desktop: Inline toggle button (hidden on mobile, has aria-controls)
  const desktopButton = screen
    .getAllByRole('button', { name: /^Filters/ })
    .find((btn) => btn.hasAttribute('aria-controls'));
  expect(desktopButton).toBeTruthy();
  expect(desktopButton).toHaveClass('hidden', 'md:inline-flex');
  expect(desktopButton).toHaveClass('min-h-11');
  expect(desktopButton).toHaveAttribute('aria-controls', 'epic-filter-panel');
});

it('mobile filter dialog opens with all filter controls and 44px+ touch targets', async () => {
  renderAt('/stories/epics', fixtures, false);
  await firstEpic();

  const mobileButton = screen.getByRole('button', { name: /^Filters \(0 active\)$/ });
  fireEvent.click(mobileButton);

  // Dialog should open with filter controls
  const dialog = screen.getByRole('dialog');
  expect(dialog).toBeInTheDocument();
  expect(dialog).toHaveClass('data-[state=open]:slide-in-from-bottom', 'duration-200');
  expect(screen.getByTestId('mobile-filter-drag-handle')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Filters' })).toBeInTheDocument();

  // All filter controls should have min-h-11 (44px)
  const stateSelect = screen.getByRole('combobox', { name: 'State' });
  const dateSelect = screen.getByRole('combobox', { name: 'Date range' });
  expect(stateSelect).toHaveClass('min-h-11');
  expect(dateSelect).toHaveClass('min-h-11');

  // Clear and Done buttons should be 44px+
  const clearButton = screen.getByRole('button', { name: 'Clear filters' });
  const doneButton = screen.getByRole('button', { name: 'Done' });
  expect(clearButton).toHaveClass('min-h-11');
  expect(doneButton).toHaveClass('min-h-11');
});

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
    expect(select.tagName).toBe('BUTTON');
    expect(select).toHaveClass('w-full', 'min-h-11');
  }
  const user = userEvent.setup();
  for (const [select, defaultLabel, labels] of [
    [stateSelect(), 'All', ['All', 'In Progress', 'Done', 'Backlog']],
    [
      dateSelect(),
      'All time',
      ['All time', 'Last 7 days', 'Last 30 days', 'This quarter', 'Custom range'],
    ],
  ] as const) {
    expect(select).toHaveTextContent(defaultLabel);
    await user.click(select);
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(labels);
    expect(screen.getByRole('option', { name: defaultLabel, selected: true })).toBeVisible();
    await user.keyboard('{Escape}');
  }
  expect(screen.getByText('Active filters: 0')).toBeVisible();
  expect(clearButton()).toBeVisible();
  expect(clearButton()).toBeDisabled();
});

it('filters by state and removes the state parameter when selecting All', async () => {
  renderAt();
  await firstEpic();

  await chooseSelectOption(stateSelect(), 'Done');
  expectEpics('COM-1', 'COM-3');
  expect(currentSearch()).toBe('?state=Done');

  await chooseSelectOption(stateSelect(), 'All');
  expectEpics('COM-1', 'COM-2', 'COM-3', 'COM-4');
  expect(currentSearch()).toBe('');
});

it('combines a relative date preset with state and counts both filters', async () => {
  renderAt();
  await firstEpic();

  await chooseSelectOption(stateSelect(), 'Done');
  await chooseSelectOption(dateSelect(), 'Last 7 days');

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

  expect(stateSelect()).toHaveTextContent('Done');
  expect(dateSelect()).toHaveTextContent('Custom range');
  expect(screen.getByRole('button', { name: 'From' })).toHaveTextContent(
    datePickerDisplay('2026-12-01')
  );
  expect(screen.getByRole('button', { name: 'To' })).toHaveTextContent(
    datePickerDisplay('2026-12-10')
  );
  expectEpics('COM-1');
  expect(screen.getByText('Active filters: 2')).toBeVisible();
});

it('stacks custom date inputs on mobile and removes their params on preset changes', async () => {
  renderAt();
  await firstEpic();

  await chooseSelectOption(dateSelect(), 'Custom range');
  const from = screen.getByRole('button', { name: 'From' });
  const to = screen.getByRole('button', { name: 'To' });
  const grid = from.closest('.grid');
  expect(grid).toHaveClass('grid-cols-1', 'sm:grid-cols-2');
  expect(grid).toContainElement(to);
  for (const trigger of [from, to]) {
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
    expect(trigger).toHaveClass('w-full');
  }

  const month = localIsoDate().slice(0, 7);
  await chooseDatePickerDay(from, `${month}-01`);
  await chooseDatePickerDay(to, `${month}-10`);
  expect(currentSearch()).toBe(`?date=custom&from=${month}-01&to=${month}-10`);
  expect(screen.getByText('Active filters: 1')).toBeVisible();

  await chooseSelectOption(dateSelect(), 'Last 30 days');
  expect(screen.queryByLabelText('From')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('To')).not.toBeInTheDocument();
  expect(currentSearch()).toBe('?date=last30');
});

it('treats unknown state and date params as All', async () => {
  renderAt('/stories/epics?state=BogusState&date=bogus&from=not-a-date&to=2026-99-99&keep=1');
  await firstEpic();

  expect(stateSelect()).toHaveTextContent(/^All$/);
  expect(dateSelect()).toHaveTextContent('All time');
  expectEpics('COM-1', 'COM-2', 'COM-3', 'COM-4');
  expect(screen.getByText('Active filters: 0')).toBeVisible();
  expect(screen.queryByLabelText('From')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('To')).not.toBeInTheDocument();
});

it('normalizes aliased presets and keeps a known URL state even without matching epics', async () => {
  renderAt('/stories/epics?state=%20bLoCkEd%20&date=%20LAST-7-DAYS%20');

  expect(await screen.findByText('No epics match the current filters.')).toBeVisible();
  expect(stateSelect()).toHaveTextContent('Blocked');
  expect(dateSelect()).toHaveTextContent('Last 7 days');
});

it('ignores custom bounds that are not real calendar dates in date-only form', async () => {
  renderAt('/stories/epics?date=custom&from=2026-12-01T00:00:00Z&to=2026-02-30');
  await firstEpic();

  expect(screen.getByRole('button', { name: 'From' })).toHaveTextContent('Pick a date');
  expect(screen.getByRole('button', { name: 'To' })).toHaveTextContent('Pick a date');
  expectEpics('COM-1', 'COM-2', 'COM-3', 'COM-4');
});

it('clears filter params while preserving unrelated search params', async () => {
  renderAt('/stories/epics?state=Done&date=last7&keep=1');
  await firstEpic();

  expect(screen.getByText('Active filters: 2')).toBeVisible();
  expect(clearButton()).toBeEnabled();
  fireEvent.click(clearButton());

  expect(currentSearch()).toBe('?keep=1');
  expect(stateSelect()).toHaveTextContent(/^All$/);
  expect(dateSelect()).toHaveTextContent('All time');
  expect(screen.getByText('Active filters: 0')).toBeVisible();
  expect(clearButton()).toBeDisabled();
  expectEpics('COM-1', 'COM-2', 'COM-3', 'COM-4');
});

it('collapses an expanded epic when either filter changes', async () => {
  renderAt();
  const epic = await firstEpic();

  for (const [select, label] of [
    [stateSelect(), 'Done'],
    [dateSelect(), 'Last 30 days'],
  ] as const) {
    fireEvent.click(epic);
    expect(epic).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Story COM-11')).toBeVisible();

    await chooseSelectOption(select, label);
    expect(epic).toHaveAttribute('aria-expanded', 'false');
    const storyText = screen.queryByText('Story COM-11');
    if (storyText) expect(storyText).not.toBeVisible();
  }
});

it('shows a filtered empty state and restores epics after clearing', async () => {
  renderAt(
    '/stories/epics',
    fixtures.map((item) => ({ ...item, created_at: oldIso }))
  );
  await firstEpic();

  await chooseSelectOption(stateSelect(), 'Done');
  await chooseSelectOption(dateSelect(), 'Last 7 days');
  expect(screen.getByText('No epics match the current filters.')).toBeVisible();
  expectEpics();

  fireEvent.click(clearButton());
  expect(screen.queryByText('No epics match the current filters.')).not.toBeInTheDocument();
  expectEpics('COM-1', 'COM-2', 'COM-3', 'COM-4');
});

it('collapses the filter panel by default with a count badge and toggles with animation classes', async () => {
  renderAt('/stories/epics', fixtures, false);
  await firstEpic();

  const buttons = screen.getAllByRole('button', { name: /^Filters/ });
  const toggle = buttons.find((btn) => btn.hasAttribute('aria-controls'))!;
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(toggle).toHaveAttribute('aria-controls', 'epic-filter-panel');
  expect(within(toggle).getByText('0')).toBeVisible();
  const panel = document.getElementById('epic-filter-panel');
  expect(panel).toHaveAttribute('aria-hidden', 'true');
  expect(panel).toHaveStyle({ gridTemplateRows: '0fr', opacity: '0' });
  expect(panel).toHaveClass('transition-[grid-template-rows,opacity]', 'duration-200', 'ease-out');
  expect(screen.queryByRole('combobox', { name: 'State' })).toBeNull();

  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  expect(panel).toHaveAttribute('aria-hidden', 'false');
  expect(panel).toHaveStyle({ gridTemplateRows: '1fr', opacity: '1' });
  expect(screen.getByRole('combobox', { name: 'State' })).toBeVisible();
  expect(toggle.querySelector('svg.lucide-chevron-down')).toHaveClass('rotate-180');

  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(panel).toHaveStyle({ gridTemplateRows: '0fr' });
});

it('renders removable filter pills for active filters and updates the count badge', async () => {
  renderAt('/stories/epics?state=Done&date=last7');
  await firstEpic();

  const buttons = screen.getAllByRole('button', { name: /^Filters/ });
  const toggle = buttons.find((btn) => btn.hasAttribute('aria-controls'))!;
  expect(within(toggle).getByText('2')).toBeVisible();
  const pills = within(screen.getByRole('list', { name: 'Active filters' }));
  expect(pills.getByText('State: Done')).toBeVisible();
  expect(pills.getByText('Date: Last 7 days')).toBeVisible();

  fireEvent.click(pills.getByRole('button', { name: 'Remove State: Done' }));
  expect(currentSearch()).toBe('?date=last7');
  expect(within(toggle).getByText('1')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Remove State: Done' })).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: 'Remove Date: Last 7 days' }));
  expect(currentSearch()).toBe('');
  expect(within(toggle).getByText('0')).toBeVisible();
  expect(screen.queryByRole('list', { name: 'Active filters' })).toBeNull();
  expectEpics('COM-1', 'COM-2', 'COM-3', 'COM-4');
});

it('removes a custom date range pill and clears both bounds', async () => {
  renderAt(
    '/stories/epics?date=custom&from=2026-12-01&to=2026-12-10',
    fixtures.map((item) => ({ ...item, created_at: '2026-12-05T00:00:00Z' }))
  );
  await firstEpic();

  const remove = screen.getByRole('button', { name: 'Remove Date: 2026-12-01 – 2026-12-10' });
  fireEvent.click(remove);
  expect(currentSearch()).toBe('');
  expect(screen.queryByLabelText('From')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('To')).not.toBeInTheDocument();
});

it('dismisses the mobile bottom sheet when swiped down', async () => {
  renderAt('/stories/epics', fixtures, false);
  await firstEpic();

  fireEvent.click(screen.getByRole('button', { name: /^Filters \(0 active\)$/ }));
  const dialog = screen.getByRole('dialog');
  const touch = (clientY: number) => ({ clientX: 0, clientY });
  fireEvent.touchStart(dialog, { touches: [touch(100)], changedTouches: [touch(100)] });
  fireEvent.touchMove(dialog, { touches: [touch(250)], changedTouches: [touch(250)] });
  fireEvent.touchEnd(dialog, { touches: [touch(250)], changedTouches: [touch(250)] });

  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});

function NavProbe() {
  const navigate = useNavigate();
  return (
    <>
      <Link to="/sophia-qa">Away</Link>
      <button type="button" onClick={() => navigate(-1)}>
        Back
      </button>
    </>
  );
}

it('keeps mobile filter state when navigating away and back', async () => {
  vi.mocked(getBacklog).mockResolvedValue(fixtures);
  render(
    <MemoryRouter initialEntries={['/stories/epics']}>
      <Routes>
        <Route
          path="/stories/epics"
          element={
            <>
              <Epics />
              <LocationProbe />
              <NavProbe />
            </>
          }
        />
        <Route
          path="/sophia-qa"
          element={
            <>
              <p>Sophia QA page</p>
              <NavProbe />
            </>
          }
        />
      </Routes>
    </MemoryRouter>
  );
  await firstEpic();

  fireEvent.click(screen.getByRole('button', { name: /^Filters \(0 active\)$/ }));
  const dialog = screen.getByRole('dialog');
  await chooseSelectOption(within(dialog).getByRole('combobox', { name: 'State' }), 'Done');
  expect(currentSearch()).toBe('?state=Done');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Done' }));

  fireEvent.click(screen.getByRole('link', { name: 'Away' }));
  expect(screen.getByText('Sophia QA page')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Back' }));
  await firstEpic();

  fireEvent.click(screen.getByRole('button', { name: /^Filters \(1 active\)$/ }));
  const reopened = screen.getByRole('dialog');
  expect(within(reopened).getByRole('combobox', { name: 'State' })).toHaveTextContent('Done');
});
