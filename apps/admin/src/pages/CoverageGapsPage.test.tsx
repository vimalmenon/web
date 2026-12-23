import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import CoverageGapsPage from './CoverageGapsPage';
import { assignStoryToEpic, getCoverageGaps, type CoverageGaps } from '../lib/helios';
import { chooseSelectOption } from '../test/select';

vi.mock('../lib/helios', () => ({
  assignStoryToEpic: vi.fn(),
  getCoverageGaps: vi.fn(),
}));

vi.mock('../lib/po', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/po')>()),
  storyProfile: () => null,
  DONE_STATES: new Set(['Done', 'Canceled']),
  STATE_TONE: {},
  PRIORITY_TONE: {},
  priorityLabel: () => '',
}));

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((q) => ({
      matches: false,
      media: q,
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
  vi.clearAllMocks();
});

function renderPage() {
  render(
    <MemoryRouter>
      <CoverageGapsPage />
    </MemoryRouter>
  );
}

describe('CoverageGapsPage', () => {
  function coverageGaps(overrides: Partial<CoverageGaps> = {}): CoverageGaps {
    return {
      orphans: [],
      empty_epics: [],
      stale_epics: [],
      epics_missing_ac: [],
      epics: [
        {
          identifier: 'COM-10',
          title: 'Active epic',
          state: 'Todo',
          priority: 1,
        },
      ],
      summary: { orphans: 0, empty_epics: 0, stale_epics: 0, epics_missing_ac: 0, total: 0 },
      ...overrides,
    };
  }

  it('renders the three coverage gap sections and item titles', async () => {
    vi.mocked(getCoverageGaps).mockResolvedValue(
      coverageGaps({
        orphans: [
          {
            identifier: 'COM-1',
            title: 'Orphan story',
            state: 'Todo',
            priority: 3,
            url: null,
            detail: 'no epic',
          },
        ],
        empty_epics: [
          {
            identifier: 'COM-2',
            title: 'Empty epic',
            state: 'Todo',
            priority: 3,
            url: null,
            detail: 'no active stories',
          },
        ],
        epics_missing_ac: [
          {
            identifier: 'COM-3',
            title: 'Epic without AC',
            state: 'Todo',
            priority: 2,
            url: null,
            detail: 'missing acceptance criteria',
          },
        ],
        summary: {
          orphans: 1,
          empty_epics: 1,
          stale_epics: 0,
          epics_missing_ac: 1,
          total: 3,
        },
      })
    );
    renderPage();

    expect(await screen.findByText('Stories with no epic')).toBeTruthy();
    expect(screen.getByText('Epics with no stories')).toBeTruthy();
    expect(screen.getByText('Epics with stale child stories')).toBeTruthy();
    expect(screen.getByText('Epics missing acceptance criteria')).toBeTruthy();
    expect(screen.getByText('Orphan story')).toBeTruthy();
    expect(screen.getByText('Empty epic')).toBeTruthy();
    expect(screen.getByText('Epic without AC')).toBeTruthy();
  });

  it('renders the empty note when there are no coverage gaps', async () => {
    vi.mocked(getCoverageGaps).mockResolvedValue(coverageGaps());
    renderPage();

    expect(
      await screen.findByText(
        'No coverage gaps — every story has an epic, every epic has active recent stories, and every epic has acceptance criteria.'
      )
    ).toBeTruthy();
  });

  it('renders stale epics and treats a stale-only report as non-empty', async () => {
    vi.mocked(getCoverageGaps).mockResolvedValue(
      coverageGaps({
        stale_epics: [
          {
            identifier: 'COM-30',
            title: 'Stale epic',
            state: 'In Progress',
            priority: 2,
            url: null,
            detail: 'stale child stories (last activity 2025-12-01)',
          },
        ],
        summary: {
          orphans: 0,
          empty_epics: 0,
          stale_epics: 1,
          epics_missing_ac: 0,
          total: 1,
        },
      })
    );
    renderPage();

    const section = (
      await screen.findByRole('heading', { name: /Epics with stale child stories/ })
    ).closest('section') as HTMLElement;
    expect(within(section).getByText('Stale epic')).toBeTruthy();
    expect(
      within(section).getByText('stale child stories (last activity 2025-12-01)')
    ).toBeTruthy();
    expect(
      screen.queryByText(
        'No coverage gaps — every story has an epic, every epic has active recent stories, and every epic has acceptance criteria.'
      )
    ).toBeNull();
  });

  it('assigns an orphan to an epic from the row and refreshes the report', async () => {
    const initial = coverageGaps({
      orphans: [
        {
          identifier: 'COM-1',
          title: 'Orphan story',
          state: 'Todo',
          priority: 3,
          url: null,
          detail: 'no epic',
        },
      ],
      summary: {
        orphans: 1,
        empty_epics: 0,
        stale_epics: 0,
        epics_missing_ac: 0,
        total: 1,
      },
    });
    const after = coverageGaps();
    vi.mocked(getCoverageGaps).mockResolvedValueOnce(initial).mockResolvedValueOnce(after);
    vi.mocked(assignStoryToEpic).mockResolvedValue({
      identifier: 'COM-1',
      epic_identifier: 'COM-10',
    });
    renderPage();

    const select = await screen.findByRole('combobox', { name: 'Assign COM-1 to epic' });
    await chooseSelectOption(select, 'COM-10 — Active epic');

    await waitFor(() => {
      expect(assignStoryToEpic).toHaveBeenCalledWith('COM-1', 'COM-10');
    });
    await waitFor(() => {
      expect(getCoverageGaps).toHaveBeenCalledTimes(2);
    });
    await waitFor(() => {
      expect(screen.queryByText('Orphan story')).toBeNull();
    });
    expect(
      screen.getByText(
        'No coverage gaps — every story has an epic, every epic has active recent stories, and every epic has acceptance criteria.'
      )
    ).toBeTruthy();
  });

  it('disables the row select while assigning', async () => {
    let resolveAssign!: (value: { identifier: string; epic_identifier: string }) => void;
    vi.mocked(assignStoryToEpic).mockReturnValue(
      new Promise((resolve) => {
        resolveAssign = resolve;
      })
    );
    vi.mocked(getCoverageGaps)
      .mockResolvedValueOnce(
        coverageGaps({
          orphans: [
            {
              identifier: 'COM-1',
              title: 'Orphan story',
              state: 'Todo',
              priority: 3,
              url: null,
              detail: 'no epic',
            },
          ],
          summary: {
            orphans: 1,
            empty_epics: 0,
            stale_epics: 0,
            epics_missing_ac: 0,
            total: 1,
          },
        })
      )
      .mockResolvedValueOnce(coverageGaps());
    renderPage();

    const select = await screen.findByRole('combobox', { name: 'Assign COM-1 to epic' });
    await chooseSelectOption(select, 'COM-10 — Active epic');

    await waitFor(() => {
      expect(select).toBeDisabled();
    });
    expect(select).toHaveTextContent('COM-10 — Active epic');
    await userEvent.setup().click(select);
    expect(screen.queryByRole('option')).toBeNull();
    resolveAssign({ identifier: 'COM-1', epic_identifier: 'COM-10' });
    await waitFor(() => {
      expect(screen.queryByText('Orphan story')).toBeNull();
    });
  });

  it('shows assignment error and retries the assignment without refreshing', async () => {
    const initial = coverageGaps({
      orphans: [
        {
          identifier: 'COM-1',
          title: 'Orphan story',
          state: 'Todo',
          priority: 3,
          url: null,
          detail: 'no epic',
        },
      ],
      summary: {
        orphans: 1,
        empty_epics: 0,
        stale_epics: 0,
        epics_missing_ac: 0,
        total: 1,
      },
    });
    vi.mocked(getCoverageGaps).mockResolvedValueOnce(initial).mockResolvedValueOnce(coverageGaps());
    vi.mocked(assignStoryToEpic)
      .mockRejectedValueOnce(new Error('epic is closed'))
      .mockResolvedValueOnce({ identifier: 'COM-1', epic_identifier: 'COM-10' });
    renderPage();

    const select = await screen.findByRole('combobox', { name: 'Assign COM-1 to epic' });
    await chooseSelectOption(select, 'COM-10 — Active epic');

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not assign COM-1: epic is closed');
    expect(getCoverageGaps).toHaveBeenCalledTimes(1);
    expect(select).toHaveTextContent('COM-10 — Active epic');

    fireEvent.click(within(alert).getByRole('button', { name: 'Retry assignment' }));
    await waitFor(() => {
      expect(assignStoryToEpic).toHaveBeenCalledTimes(2);
      expect(getCoverageGaps).toHaveBeenCalledTimes(2);
    });
    await waitFor(() => {
      expect(screen.queryByText('Orphan story')).toBeNull();
    });
  });

  it('shows a note when no epics are available on an orphan row', async () => {
    vi.mocked(getCoverageGaps).mockResolvedValue(
      coverageGaps({
        epics: [],
        orphans: [
          {
            identifier: 'COM-1',
            title: 'Orphan story',
            state: 'Todo',
            priority: 3,
            url: null,
            detail: 'no epic',
          },
        ],
        summary: {
          orphans: 1,
          empty_epics: 0,
          stale_epics: 0,
          epics_missing_ac: 0,
          total: 1,
        },
      })
    );
    renderPage();

    expect(await screen.findByText('No epics available to assign.')).toBeTruthy();
  });

  it('renders the error note when the fetch fails', async () => {
    vi.mocked(getCoverageGaps).mockRejectedValue(new Error('backend unavailable'));
    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Could not reach the product-owner backend.')).toBeTruthy();
    });
  });
});
