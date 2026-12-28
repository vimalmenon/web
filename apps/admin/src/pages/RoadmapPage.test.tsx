import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import RoadmapPage from './RoadmapPage';
import { ACTIVE_PROFILE_STORAGE_KEY, storeProfile } from '../lib/activeProfile';
import { getRoadmap, syncRoadmap } from '../lib/helios';
import type { Roadmap } from '../lib/helios';

vi.mock('../lib/helios', () => ({
  getRoadmap: vi.fn(),
  syncRoadmap: vi.fn(),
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

afterEach(() => {
  cleanup();
  localStorage.removeItem(ACTIVE_PROFILE_STORAGE_KEY);
});

beforeEach(() => {
  vi.clearAllMocks();
});

function renderPage() {
  render(
    <MemoryRouter>
      <RoadmapPage />
    </MemoryRouter>
  );
}

describe('RoadmapPage', () => {
  it('scopes epic and orphan stories and passes the profile when syncing an empty view', async () => {
    storeProfile('vimalmenon');
    const story = {
      identifier: 'COM-1',
      title: 'Other story',
      priority: null,
      state: 'Todo',
      labels: ['profile:admin'],
      description: null,
    };
    vi.mocked(getRoadmap).mockResolvedValue({
      epics: [{ identifier: 'COM-100', title: 'Other epic', stories: [story] }],
      orphans: [{ ...story, identifier: 'COM-2' }],
    });
    vi.mocked(syncRoadmap).mockResolvedValue({
      epics: [],
      orphans: [{ ...story, title: 'Selected story', labels: ['profile:vimalmenon'] }],
    });
    renderPage();

    expect(await screen.findByText('No roadmap stories for Vimal Menon yet.')).toBeTruthy();
    expect(
      screen.getByText('Showing Vimal Menon').closest('[data-profile-scope="scoped"]')
    ).toBeTruthy();
    expect(getRoadmap).toHaveBeenCalledWith('vimalmenon');
    fireEvent.click(screen.getByRole('button', { name: 'Sync to wiki' }));
    expect(await screen.findByText('Selected story')).toBeTruthy();
    expect(screen.getByText('Profile: Vimal Menon')).toBeTruthy();
    expect(screen.queryByText('profile:vimalmenon')).toBeNull();
    expect(syncRoadmap).toHaveBeenCalledWith('vimalmenon');
  });

  it('shows loading skeleton while the roadmap fetch is pending', () => {
    vi.mocked(getRoadmap).mockReturnValue(new Promise(() => {}));
    renderPage();

    expect(screen.getByText('Loading')).toBeTruthy();
  });

  it('shows the empty state when no roadmap exists', async () => {
    vi.mocked(getRoadmap).mockResolvedValue(null as unknown as Roadmap);
    renderPage();

    expect(
      await screen.findByText('No roadmap yet — click "Sync to wiki" to generate it.')
    ).toBeTruthy();
  });

  it('shows an error and retries the roadmap fetch', async () => {
    vi.mocked(getRoadmap).mockRejectedValueOnce(new Error('backend unavailable'));
    renderPage();

    expect(await screen.findByText('Could not reach the product-owner backend.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();

    vi.mocked(getRoadmap).mockResolvedValue(null as unknown as Roadmap);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(
      await screen.findByText('No roadmap yet — click "Sync to wiki" to generate it.')
    ).toBeTruthy();
  });

  it('applies accessible tones to the summary cards', async () => {
    vi.mocked(getRoadmap).mockResolvedValue({
      epics: [
        {
          identifier: 'COM-100',
          title: 'Epic',
          stories: [
            {
              identifier: 'COM-1',
              title: 'Story',
              priority: 2,
              state: 'In Progress',
              labels: [],
              description: null,
            },
          ],
        },
      ],
      orphans: [],
    });
    renderPage();

    await screen.findByText('In progress', { selector: 'p' });

    expect(
      screen
        .getByText('In progress', { selector: 'p' })
        .parentElement?.previousElementSibling?.className.includes('text-info')
    ).toBe(true);
    expect(
      screen
        .getByText('Completed', { selector: 'p' })
        .parentElement?.previousElementSibling?.className.includes('text-badge-success')
    ).toBe(true);
  });

  it('renders the board and list views', async () => {
    vi.mocked(getRoadmap).mockResolvedValue({
      epics: [
        {
          identifier: 'COM-100',
          title: 'Epic',
          stories: [
            {
              identifier: 'COM-1',
              title: 'Story',
              priority: 2,
              state: 'In Progress',
              labels: [],
              description: 'has details',
            },
          ],
        },
      ],
      orphans: [],
    });
    renderPage();

    await screen.findByText('In progress', { selector: 'p' });

    fireEvent.click(screen.getByRole('tab', { name: 'Board' }));
    expect((await screen.findAllByText('In Progress')).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('tab', { name: 'List' }));
    expect((await screen.findAllByText(/Epic/)).length).toBeGreaterThan(0);
  });
});
