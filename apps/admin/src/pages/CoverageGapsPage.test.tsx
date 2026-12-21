import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import CoverageGapsPage from './CoverageGapsPage';
import { getCoverageGaps } from '../lib/helios';

vi.mock('../lib/helios', () => ({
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
  it('renders the three coverage gap sections and item titles', async () => {
    vi.mocked(getCoverageGaps).mockResolvedValue({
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
      summary: { orphans: 1, empty_epics: 1, epics_missing_ac: 1, total: 3 },
    });
    renderPage();

    expect(await screen.findByText('Stories with no epic')).toBeTruthy();
    expect(screen.getByText('Epics with no stories')).toBeTruthy();
    expect(screen.getByText('Epics missing acceptance criteria')).toBeTruthy();
    expect(screen.getByText('Orphan story')).toBeTruthy();
    expect(screen.getByText('Empty epic')).toBeTruthy();
    expect(screen.getByText('Epic without AC')).toBeTruthy();
  });

  it('renders the empty note when there are no coverage gaps', async () => {
    vi.mocked(getCoverageGaps).mockResolvedValue({
      orphans: [],
      empty_epics: [],
      epics_missing_ac: [],
      summary: { orphans: 0, empty_epics: 0, epics_missing_ac: 0, total: 0 },
    });
    renderPage();

    expect(
      await screen.findByText(
        'No coverage gaps — every story has an epic, every epic has stories, and every epic has acceptance criteria.'
      )
    ).toBeTruthy();
  });

  it('renders the error note when the fetch fails', async () => {
    vi.mocked(getCoverageGaps).mockRejectedValue(new Error('backend unavailable'));
    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Could not reach the product-owner backend.')).toBeTruthy();
    });
  });
});
