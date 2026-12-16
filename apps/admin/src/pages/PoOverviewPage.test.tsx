import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';

function LocationProbe() {
  return <div data-testid="location">{useLocation().pathname}</div>;
}
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import PoOverviewPage from './PoOverviewPage';
import {
  createStoryFromUxSuggestion,
  getCaptureStatus,
  getStoryFeatureStories,
  getStoryFeaturesRollup,
  getUxSuggestions,
} from '../lib/helios';

vi.mock('../lib/helios', () => ({
  createStoryFromUxSuggestion: vi.fn(),
  getCaptureStatus: vi.fn(),
  getStoryFeatureStories: vi.fn(),
  getStoryFeaturesRollup: vi.fn(),
  getUxSuggestions: vi.fn(),
}));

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
  vi.mocked(getStoryFeaturesRollup).mockResolvedValue({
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
  });
});

afterEach(cleanup);

describe('PoOverviewPage', () => {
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
    expect(screen.getByTestId('location').textContent).toBe('/product-owner/create');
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
