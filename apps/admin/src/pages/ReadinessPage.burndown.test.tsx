import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addIsoDays,
  burndownBounds,
  formatBurndownDate,
  localIsoDate,
  sevenDayWindow,
} from '../lib/burndownWindow';
import { getBurndown, getReadiness, transitionStory, type Burndown } from '../lib/helios';
import {
  calendarDayName,
  chooseDatePickerDay,
  datePickerDisplay,
  openDatePickerMonth,
} from '../test/datePicker';
import ReadinessPage from './ReadinessPage';

vi.mock('../lib/helios', () => ({
  getReadiness: vi.fn(),
  getBurndown: vi.fn(),
  transitionStory: vi.fn(),
}));

vi.mock('../lib/po', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/po')>()),
  storyProfile: () => null,
  DONE_STATES: new Set(['Done', 'Canceled']),
  STATE_TONE: {},
  PRIORITY_TONE: {},
  priorityLabel: () => '',
}));

vi.mock('../lib/storyFeatures', () => ({
  useStoryFeatures: () => ({
    features: {},
    loading: false,
    error: false,
    featureFor: () => null,
  }),
}));

const todayIso = localIsoDate();
const week = sevenDayWindow(todayIso);
const sprintBurndown: Burndown = {
  ...week,
  empty: false,
  remaining: 6,
  total: 12,
  completed: 6,
  points: Array.from({ length: 7 }, (_, i) => ({
    date: addIsoDays(week.start, i),
    remaining: 12 - i,
    ideal: 12 - 2 * i,
    created: 0,
    finished: i ? 1 : 0,
  })),
};
const emptyBurndown: Burndown = {
  empty: true,
  remaining: 0,
  total: 0,
  completed: 0,
  points: [],
  start: null,
  end: null,
};
const chartName = 'Sprint burn-down chart';

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

afterEach(cleanup);

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getReadiness).mockResolvedValue({
    summary: { total: 0, ready: 0, needs_work: 0 },
    stories: [],
  });
  vi.mocked(getBurndown).mockResolvedValue(sprintBurndown);
});

function renderPage() {
  render(
    <MemoryRouter>
      <ReadinessPage />
    </MemoryRouter>
  );
}

describe('Readiness burn-down', () => {
  it('renders date and count ticks, HTML gridlines and a responsive four-series chart', async () => {
    renderPage();

    const chart = await screen.findByRole('img', { name: chartName });
    const wrapper = chart.closest('.min-w-0.max-w-full');
    expect(wrapper).not.toBeNull();
    expect(wrapper?.outerHTML).not.toMatch(/(?:min-)?w-\[[\d.]+px\]|overflow-x-/);
    expect(chart.querySelectorAll('polyline, path, line')).toHaveLength(4);
    const xLabels = screen.getAllByTestId('burndown-x-tick').map((tick) => tick.textContent);
    expect(xLabels).toEqual(
      [0, 2, 3, 5, 6].map((i) => formatBurndownDate(sprintBurndown.points[i].date))
    );
    expect(screen.getAllByTestId('burndown-y-tick').map((tick) => tick.textContent)).toEqual([
      '12',
      '9',
      '6',
      '3',
      '0',
    ]);
    expect(screen.getAllByTestId('burndown-gridline')).toHaveLength(5);
    for (const label of ['Actual', 'Ideal', 'Created', 'Finished']) {
      expect(screen.getByText(label)).toBeTruthy();
    }
  });

  it('provides labelled date controls with visible focus and touch-sized targets', async () => {
    renderPage();

    const group = within(await screen.findByRole('group', { name: 'Start date' }));
    const trigger = group.getByRole('button', { name: 'Start date' });
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect([...trigger.classList]).toEqual(
      expect.arrayContaining([
        'min-h-11',
        'focus-visible:outline',
        'focus-visible:outline-2',
        'focus-visible:outline-offset-2',
        'focus-visible:outline-primary',
      ])
    );
    for (const name of ['Apply', '7 days', 'Reset']) {
      expect(group.getByRole('button', { name }).classList.contains('min-h-11')).toBe(true);
    }
    expect(group.getByRole<HTMLButtonElement>('button', { name: 'Apply' }).disabled).toBe(true);
    expect(screen.getByText('Default window')).toBeTruthy();
    await waitFor(() => expect(getBurndown).toHaveBeenCalledExactlyOnceWith());
  });

  it('applies the seven-day window and resets back to the zero-argument request', async () => {
    renderPage();
    await screen.findByRole('img', { name: chartName });

    const preset = await screen.findByRole('button', { name: '7 days' });
    fireEvent.click(preset);
    expect(getBurndown).toHaveBeenLastCalledWith({ start: week.start });
    const trigger = screen.getByRole('button', { name: 'Start date' });
    expect(trigger.textContent).toBe(datePickerDisplay(week.start));
    expect(screen.getByText('7-day window')).toBeTruthy();
    expect(preset.getAttribute('aria-pressed')).toBe('true');
    await screen.findByRole('img', { name: chartName });

    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(getBurndown).toHaveBeenLastCalledWith();
    expect(trigger.textContent).toBe('Pick a date');
    expect(screen.getByText('Default window')).toBeTruthy();
    expect(preset.getAttribute('aria-pressed')).toBe('false');
    await screen.findByRole('img', { name: chartName });
  });

  it('applies the custom date and refreshes the active date rather than an unapplied edit', async () => {
    renderPage();

    const trigger = await screen.findByRole('button', { name: 'Start date' });
    const start = addIsoDays(todayIso, -10);
    await chooseDatePickerDay(trigger, start);
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(getBurndown).toHaveBeenLastCalledWith({ start });
    expect(screen.getByText('Custom window')).toBeTruthy();
    await screen.findByRole('img', { name: chartName });

    await chooseDatePickerDay(trigger, addIsoDays(todayIso, -11));
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(getBurndown).toHaveBeenCalledTimes(3);
    expect(getBurndown).toHaveBeenLastCalledWith({ start });
    await screen.findByRole('img', { name: chartName });
  });

  const { minStart, maxEnd } = burndownBounds(todayIso);
  it.each([
    { boundary: minStart, offset: -1, navigation: /previous month/i },
    { boundary: maxEnd, offset: 1, navigation: /next month/i },
  ])(
    'prevents applying a start outside the $navigation boundary',
    async ({ boundary, offset, navigation }) => {
      renderPage();

      const trigger = await screen.findByRole('button', { name: 'Start date' });
      const { user, dialog, grid } = await openDatePickerMonth(trigger, boundary);
      expect(dialog.getByRole('button', { name: navigation }).getAttribute('aria-disabled')).toBe(
        'true'
      );
      expect(
        grid.getByRole<HTMLButtonElement>('button', { name: calendarDayName(boundary) }).disabled
      ).toBe(false);
      const outside = addIsoDays(boundary, offset);
      const day = grid.queryByRole<HTMLButtonElement>('button', { name: calendarDayName(outside) });
      if (outside.slice(0, 7) === boundary.slice(0, 7) || day) {
        expect(day?.disabled).toBe(true);
        if (day) await user.click(day);
      }

      await user.keyboard('{Escape}');
      expect(trigger.textContent).toBe('Pick a date');
      const apply = screen.getByRole<HTMLButtonElement>('button', { name: 'Apply' });
      expect(apply.disabled).toBe(true);
      fireEvent.click(apply);
      await waitFor(() => expect(getBurndown).toHaveBeenCalledExactlyOnceWith());
    }
  );

  it('shows a loading skeleton with the window controls still available', async () => {
    vi.mocked(getBurndown).mockReturnValueOnce(new Promise(() => {}));
    renderPage();

    expect(await screen.findByRole('group', { name: 'Start date' })).toBeTruthy();
    expect(screen.getByRole('status', { name: 'Loading' })).toBeTruthy();
    expect(screen.queryByRole('img', { name: chartName })).toBeNull();
  });

  it.each([true, false])('shows the empty state for no points (empty=%s)', async (empty) => {
    vi.mocked(getBurndown).mockResolvedValueOnce({ ...emptyBurndown, empty });
    renderPage();

    expect(await screen.findByText(/^No sprint\/date data yet/)).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Start date' })).toBeTruthy();
    expect(screen.queryByRole('img', { name: chartName })).toBeNull();
  });

  it('shows a burn-down-only error and retries the default request', async () => {
    vi.mocked(getBurndown).mockRejectedValueOnce(new Error('Network error'));
    renderPage();

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not reach the product-owner backend.');
    expect(screen.getByText(/^No active stories in the backlog/)).toBeTruthy();
    expect(screen.queryByRole('img', { name: chartName })).toBeNull();
    fireEvent.click(within(alert).getByRole('button', { name: 'Retry' }));
    expect(getBurndown).toHaveBeenLastCalledWith();
    expect(getReadiness).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('img', { name: chartName })).toBeTruthy();
  });

  it('shows the date error and retries the selected window without refreshing readiness', async () => {
    renderPage();
    await screen.findByRole('img', { name: chartName });

    vi.mocked(getBurndown).mockRejectedValueOnce(new Error('Invalid start date.'));
    fireEvent.click(screen.getByRole('button', { name: '7 days' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Invalid start date.');
    fireEvent.click(within(alert).getByRole('button', { name: 'Retry' }));
    expect(getBurndown).toHaveBeenLastCalledWith({ start: week.start });
    expect(getReadiness).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('img', { name: chartName })).toBeTruthy();
  });

  it('refreshes the selected window after moving a story', async () => {
    vi.mocked(getReadiness).mockResolvedValue({
      summary: { total: 1, ready: 0, needs_work: 1 },
      stories: [
        {
          identifier: 'US-1',
          state: 'Backlog',
          title: 'Story US-1',
          priority: 3,
          missing_sections: [],
          parent: null,
          epic_linked: true,
          ready: false,
          url: null,
        },
      ],
    });
    vi.mocked(transitionStory).mockResolvedValue({ identifier: 'US-1', state: 'Ready' });
    renderPage();
    await screen.findByRole('img', { name: chartName });
    fireEvent.click(await screen.findByRole('button', { name: '7 days' }));
    await screen.findByRole('img', { name: chartName });

    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Mark ready' })));
    expect(transitionStory).toHaveBeenCalledWith('US-1', 'Ready');
    expect(getBurndown).toHaveBeenCalledTimes(3);
    expect(getBurndown).toHaveBeenLastCalledWith({ start: week.start });
  });

  it('ignores a superseded response that arrives after a window change', async () => {
    let resolveDefault: (data: Burndown) => void = () => {};
    vi.mocked(getBurndown).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveDefault = resolve;
      })
    );
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: '7 days' }));
    await screen.findByRole('img', { name: chartName });

    await act(async () => resolveDefault(emptyBurndown));
    expect(screen.getByRole('img', { name: chartName })).toBeTruthy();
    expect(screen.getByText('7-day window')).toBeTruthy();
  });
});
