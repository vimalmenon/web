import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';

function LocationProbe() {
  return <div data-testid="location">{useLocation().pathname}</div>;
}
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import PoOverviewPage from './PoOverviewPage';
import {
  createStoryFromUxSuggestion,
  getCaptureStatus,
  getRecentActivity,
  getStoryFeatureStories,
  getStoryFeaturesRollup,
  getStoryStructureCompliance,
  getUxSuggestions,
  type RecentActivityItem,
  type StoryFeaturesRollup,
} from '../lib/helios';

vi.mock('../lib/helios', () => ({
  createStoryFromUxSuggestion: vi.fn(),
  getCaptureStatus: vi.fn(),
  getRecentActivity: vi.fn(),
  getStoryFeatureStories: vi.fn(),
  getStoryFeaturesRollup: vi.fn(),
  getStoryStructureCompliance: vi.fn(),
  getUxSuggestions: vi.fn(),
}));

const standardRollup: StoryFeaturesRollup = {
  features: [
    { feature: 'Product Owner', done: 1, total: 2 },
    { feature: 'Oracle', done: 0, total: 0 },
    { feature: 'Blog Writer', done: 0, total: 0 },
    { feature: 'YouTube Script', done: 0, total: 0 },
    { feature: 'Code Analyst', done: 0, total: 0 },
    { feature: 'Wiki', done: 0, total: 0 },
    { feature: 'Q&A', done: 0, total: 0 },
    { feature: 'UX Designer', done: 0, total: 0 },
    { feature: 'Marketing', done: 0, total: 0 },
    { feature: 'Observability', done: 0, total: 0 },
  ],
  unclassified: { feature: 'unclassified', done: 0, total: 1 },
  total_stories: 3,
  done_stories: 1,
  classified: 1,
  unclassified_count: 1,
};

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((q) => ({
      matches: false,
      media: q,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getCaptureStatus).mockResolvedValue([]);
  vi.mocked(getRecentActivity).mockResolvedValue([]);
  vi.mocked(getUxSuggestions).mockResolvedValue([]);
  vi.mocked(createStoryFromUxSuggestion).mockImplementation(async (id) => ({
    identifier: 'COM-900',
    url: null,
    suggestion_id: id,
  }));
  vi.mocked(getStoryFeatureStories).mockResolvedValue([
    { identifier: 'COM-101', title: 'PO backlog', state: 'Done', parent: 'COM-100' },
    { identifier: 'COM-102', title: 'PO picks', state: 'In Progress', parent: 'COM-100' },
  ]);
  vi.mocked(getStoryFeaturesRollup).mockResolvedValue(standardRollup);
  vi.mocked(getStoryStructureCompliance).mockResolvedValue({
    total: 10,
    missing_acceptance_criteria: 0,
    unparented: 0,
  });
});

afterEach(cleanup);

describe('PoOverviewPage', () => {
  it('renders the shared Skeleton inside a shared Card while the rollup loads', async () => {
    let resolveRollup!: (value: StoryFeaturesRollup) => void;
    vi.mocked(getStoryFeaturesRollup).mockReturnValue(
      new Promise((resolve) => {
        resolveRollup = resolve;
      })
    );
    const { container } = render(
      <MemoryRouter>
        <PoOverviewPage />
      </MemoryRouter>
    );

    await screen.findByText('No stories picked or finished yet.');

    const loading = screen.getByText('Loading');
    expect(loading.classList.contains('sr-only')).toBe(true);
    const skeleton = loading.closest('[aria-busy="true"]');
    expect(skeleton).not.toBeNull();
    expect(skeleton?.getAttribute('aria-live')).toBe('polite');
    const rows = skeleton?.querySelectorAll('.animate-pulse');
    expect(rows).toHaveLength(6);
    for (const row of rows ?? []) {
      expect([...row.classList]).toEqual(
        expect.arrayContaining(['h-10', 'animate-pulse', 'rounded', 'bg-muted/70'])
      );
    }
    expect(container.querySelectorAll('.animate-pulse')).toHaveLength(6);

    const card = skeleton?.closest('.rounded-card');
    expect(card).not.toBeNull();
    for (const className of ['rounded-card', 'border', 'border-border', 'bg-surface']) {
      expect(card?.classList.contains(className)).toBe(true);
    }
    expect(screen.queryByText('1 of 2 complete')).toBeNull();
    expect(screen.queryByRole('progressbar')).toBeNull();

    resolveRollup(standardRollup);

    expect(await screen.findByText('1 of 2 complete')).toBeTruthy();
    expect(screen.queryByText('Loading')).toBeNull();
    expect(document.querySelector('[aria-busy="true"]')).toBeNull();
  });

  it('reuses the shared PageHeader and feature Card', async () => {
    render(
      <MemoryRouter>
        <PoOverviewPage />
      </MemoryRouter>
    );

    const heading = screen.getByRole('heading', { name: 'Overview', level: 1 });
    expect(heading.tagName).toBe('H1');
    const header = heading.closest('header.mb-4');
    expect(header).not.toBeNull();
    expect(header?.contains(screen.getByText("What's shipped per product area."))).toBe(true);
    expect(header?.contains(screen.getByRole('img', { name: 'Product Owner portrait' }))).toBe(
      true
    );

    const progress = await screen.findByText('1 of 2 complete');
    const card = progress.closest('.rounded-card');
    expect(card).not.toBeNull();
    for (const className of ['rounded-card', 'border', 'border-border', 'bg-surface']) {
      expect(card?.classList.contains(className)).toBe(true);
    }
    expect(card?.contains(progress)).toBe(true);
    expect(card?.querySelector('details > summary')?.contains(progress)).toBe(true);
  });

  it('shows the Product Owner portrait in the Overview header', async () => {
    render(
      <MemoryRouter>
        <PoOverviewPage />
      </MemoryRouter>
    );

    const header = screen.getByRole('heading', { name: 'Overview' }).parentElement?.parentElement;
    expect(header).not.toBeNull();
    const image = screen.getByRole('img', { name: /Product Owner portrait/ });
    expect(header?.contains(image)).toBe(true);
    expect(image.getAttribute('src')).toBe('/avatars/product-owner.jpg');
    expect(image.classList.contains('rounded-full')).toBe(true);
    expect(image.classList.contains('object-cover')).toBe(true);
    await screen.findByText('1 of 2 complete');
  });

  it('shows Product Owner initials if the portrait fails to load', async () => {
    render(
      <MemoryRouter>
        <PoOverviewPage />
      </MemoryRouter>
    );

    fireEvent.error(screen.getByAltText('Product Owner portrait'));

    expect(screen.queryByAltText('Product Owner portrait')).toBeNull();
    expect(screen.getByRole('img', { name: 'Product Owner portrait' }).textContent).toBe('PO');
    await screen.findByText('1 of 2 complete');
  });

  it('shows feature progress cards', async () => {
    render(
      <MemoryRouter>
        <PoOverviewPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('1 of 2 complete')).toBeTruthy();
    expect(screen.getByText(/Product Owner/)).toBeTruthy();

    const progressbar = screen.getByRole('progressbar', { name: /Product Owner completion/ });
    expect(progressbar).toBeTruthy();
    expect(progressbar.getAttribute('aria-valuenow')).toBe('50');
    expect(screen.getByText(/Unclassified/)).toBeTruthy();
    const compliance = screen.getByRole('region', { name: 'Story structure compliance' });
    expect(await within(compliance).findByText('Stories checked')).toBeTruthy();
  });

  it('navigates to create a new story', () => {
    render(
      <MemoryRouter initialEntries={['/product-owner/overview']}>
        <PoOverviewPage />
        <LocationProbe />
      </MemoryRouter>
    );

    expect(screen.getByRole('button', { name: /New story/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /New story/ }));
    expect(screen.getByTestId('location').textContent).toBe('/stories/create');
  });

  it('shows the empty state for an empty backlog', async () => {
    vi.mocked(getStoryFeaturesRollup).mockResolvedValue({
      features: [],
      unclassified: { feature: 'unclassified', done: 0, total: 0 },
      total_stories: 0,
      done_stories: 0,
      classified: 0,
      unclassified_count: 0,
    });

    render(
      <MemoryRouter>
        <PoOverviewPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('No backlog items.')).toBeTruthy();
  });

  it('shows the empty state when no features have stories', async () => {
    vi.mocked(getStoryFeaturesRollup).mockResolvedValue({
      features: [
        { feature: 'Product Owner', done: 0, total: 0 },
        { feature: 'Oracle', done: 0, total: 0 },
      ],
      unclassified: { feature: 'unclassified', done: 0, total: 1 },
      total_stories: 1,
      done_stories: 0,
      classified: 0,
      unclassified_count: 1,
    });

    render(
      <MemoryRouter>
        <PoOverviewPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('No features yet.')).toBeTruthy();
    expect(screen.queryByRole('progressbar', { name: /Product Owner completion/ })).toBeNull();
    expect(screen.getByText(/Unclassified/)).toBeTruthy();
  });

  it('loads and renders stories when a feature is expanded', async () => {
    render(
      <MemoryRouter>
        <PoOverviewPage />
      </MemoryRouter>
    );

    fireEvent.click(await screen.findByText('Product Owner'));

    expect(await screen.findByText('COM-101')).toBeTruthy();
    expect(getStoryFeatureStories).toHaveBeenCalledWith('Product Owner');
    expect(screen.getByText('COM-102')).toBeTruthy();
    expect(screen.getByText('Done')).toBeTruthy();
    expect(screen.getByText('In Progress')).toBeTruthy();
  });

  it('reconciles expanded stories with the feature total', async () => {
    render(
      <MemoryRouter>
        <PoOverviewPage />
      </MemoryRouter>
    );

    fireEvent.click(await screen.findByText('Product Owner'));

    expect(await screen.findByText('COM-101')).toBeTruthy();
    expect(screen.getAllByText(/^COM-1/).length).toBe(2);
  });

  it('keeps the header portrait accessible and action touch targets at least 44px tall', async () => {
    render(
      <MemoryRouter>
        <PoOverviewPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('img', { name: /Product Owner portrait/ })).toBeTruthy();
    expect(screen.getByAltText('Product Owner portrait')).toBeTruthy();

    const newStory = screen.getByRole('button', { name: /New story/ });
    const featureCatalog = screen.getByRole('button', { name: /Feature catalog/ });
    expect(newStory.classList.contains('min-h-11')).toBe(true);
    expect(featureCatalog.classList.contains('min-h-11')).toBe(true);

    await screen.findByText('1 of 2 complete');
  });
});

describe('PoOverviewPage recent activity', () => {
  const finishedStory = {
    identifier: 'COM-978',
    title: 'Record pickup timestamps',
    state: 'Done',
    priority: 3,
    picked_at: new Date(Date.now() - 3_900_000).toISOString(),
    finished_at: new Date(Date.now() - 120_000).toISOString(),
    picked_by_agent: 'macbook',
    finished_by_agent: 'macbook',
    agent: 'macbook',
    event: 'finished',
  } satisfies RecentActivityItem;

  it('shows picked and finished stories with relative times and full timestamps', async () => {
    const pickedTitle =
      'Make it easier to review long Product Owner story titles on a narrow mobile screen';
    vi.mocked(getRecentActivity).mockResolvedValue([
      finishedStory,
      {
        identifier: 'COM-979',
        title: pickedTitle,
        picked_at: new Date().toISOString(),
        finished_at: null,
        agent: 'homelab',
        event: 'picked',
      },
    ]);

    render(
      <MemoryRouter>
        <PoOverviewPage />
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Recently picked / finished' })).toBeTruthy();
    const finished = within(await screen.findByRole('group', { name: /^COM-978/ }));
    expect(finished.getByText('COM-978')).toBeTruthy();
    expect(finished.getByText(finishedStory.title)).toBeTruthy();
    expect(finished.getByText('macbook')).toBeTruthy();
    expect(finished.getByText('Finished', { exact: true })).toBeTruthy();
    for (const iso of [finishedStory.picked_at, finishedStory.finished_at]) {
      const time = finished.getByTitle(iso);
      expect(time.tagName).toBe('TIME');
      expect(time.getAttribute('datetime')).toBe(iso);
      expect(time.textContent).toMatch(/^(just now|\d+[mhd] ago)$/);
    }

    const picked = within(screen.getByRole('group', { name: /^COM-979/ }));
    expect(picked.getByText(pickedTitle)).toBeTruthy();
    expect(picked.getByText('homelab')).toBeTruthy();
    expect(picked.getByText('Picked', { exact: true })).toBeTruthy();
    expect(picked.getByText('Finished: —')).toBeTruthy();
    expect(screen.getByText('2 recent')).toBeTruthy();
  });

  it('shows an empty state when no stories have been picked or finished', async () => {
    render(
      <MemoryRouter>
        <PoOverviewPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('No stories picked or finished yet.')).toBeTruthy();
  });

  it('retries recent activity without fetching the rollup again', async () => {
    vi.mocked(getRecentActivity)
      .mockRejectedValueOnce(new Error('recent activity unavailable'))
      .mockResolvedValueOnce([finishedStory]);

    render(
      <MemoryRouter>
        <PoOverviewPage />
      </MemoryRouter>
    );

    const activity = within(screen.getByRole('region', { name: 'Recently picked / finished' }));
    expect(await activity.findByText('Could not load recent activity.')).toBeTruthy();
    expect(screen.getByText('1 of 2 complete')).toBeTruthy();
    fireEvent.click(activity.getByRole('button', { name: 'Retry' }));

    expect(await activity.findByText('COM-978')).toBeTruthy();
    expect(getRecentActivity).toHaveBeenCalledTimes(2);
    expect(getStoryFeaturesRollup).toHaveBeenCalledTimes(1);
  });

  it('shows recent activity even when the rollup fails', async () => {
    vi.mocked(getStoryFeaturesRollup).mockRejectedValueOnce(new Error('rollup unavailable'));
    vi.mocked(getRecentActivity).mockResolvedValue([finishedStory]);

    render(
      <MemoryRouter>
        <PoOverviewPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Could not load the rollup.')).toBeTruthy();
    const activity = within(screen.getByRole('region', { name: 'Recently picked / finished' }));
    expect(activity.getByRole('heading')).toBeTruthy();
    expect(await activity.findByText('COM-978')).toBeTruthy();
  });
});

describe('PoOverviewPage error state', () => {
  it('shows an error note with retry and re-fetches on retry', async () => {
    vi.mocked(getStoryFeaturesRollup).mockRejectedValueOnce(new Error('backend unavailable'));

    render(
      <MemoryRouter>
        <PoOverviewPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Could not load the rollup.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();

    vi.mocked(getStoryFeaturesRollup).mockResolvedValue({
      features: [],
      unclassified: { feature: 'unclassified', done: 0, total: 0 },
      total_stories: 0,
      done_stories: 0,
      classified: 0,
      unclassified_count: 0,
    });
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('No backlog items.')).toBeTruthy();
  });
});

describe('PoOverviewPage rollup freshness guard', () => {
  const staleRollup = {
    features: [{ feature: 'Product Owner', done: 1, total: 2 }],
    unclassified: { feature: 'unclassified', done: 0, total: 1 },
    total_stories: 3,
    done_stories: 1,
    classified: 1,
    unclassified_count: 1,
    computed_at: new Date(Date.now() - 30 * 60_000).toISOString(),
    stale_after_minutes: 15,
  };

  const freshRollup = {
    features: [{ feature: 'Product Owner', done: 1, total: 2 }],
    unclassified: { feature: 'unclassified', done: 0, total: 1 },
    total_stories: 3,
    done_stories: 1,
    classified: 1,
    unclassified_count: 1,
    computed_at: new Date().toISOString(),
    stale_after_minutes: 15,
  };

  it('disables drill-down controls for a stale rollup', async () => {
    vi.mocked(getStoryFeaturesRollup).mockResolvedValue(staleRollup);

    render(
      <MemoryRouter>
        <PoOverviewPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('This progress data is stale.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Refresh rollup' })).toBeTruthy();

    const summary = screen.getByText('Product Owner').closest('summary');
    expect(summary).toBeTruthy();
    expect(summary?.getAttribute('aria-disabled')).toBe('true');

    fireEvent.click(screen.getByText('Product Owner'));
    expect(getStoryFeatureStories).not.toHaveBeenCalled();
  });

  it('does not show stale text for a fresh rollup', async () => {
    vi.mocked(getStoryFeaturesRollup).mockResolvedValue(freshRollup);

    render(
      <MemoryRouter>
        <PoOverviewPage />
      </MemoryRouter>
    );

    await screen.findByText('1 of 2 complete');
    expect(screen.queryByText(/stale/i)).toBeNull();
  });

  it('removes the stale banner after a successful refresh', async () => {
    vi.mocked(getStoryFeaturesRollup).mockResolvedValue(staleRollup);

    render(
      <MemoryRouter>
        <PoOverviewPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('This progress data is stale.')).toBeTruthy();

    vi.mocked(getStoryFeaturesRollup).mockResolvedValue(freshRollup);
    fireEvent.click(screen.getByRole('button', { name: 'Refresh rollup' }));

    await waitFor(() => {
      expect(screen.queryByText(/stale/i)).toBeNull();
    });
  });

  it('retains the stale banner and shows a failure message when refresh fails', async () => {
    vi.mocked(getStoryFeaturesRollup).mockResolvedValue(staleRollup);

    render(
      <MemoryRouter>
        <PoOverviewPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('This progress data is stale.')).toBeTruthy();

    vi.mocked(getStoryFeaturesRollup).mockRejectedValueOnce(new Error('refresh unavailable'));
    fireEvent.click(screen.getByRole('button', { name: 'Refresh rollup' }));

    expect(await screen.findByText('Refresh failed — showing the last known data.')).toBeTruthy();
    expect(screen.getByText('This progress data is stale.')).toBeTruthy();
  });
});
