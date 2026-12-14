import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';

function LocationProbe() {
  return <div data-testid="location">{useLocation().pathname}</div>;
}
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import PoOverviewPage from './PoOverviewPage';
import { getStoryFeatureStories, getStoryFeaturesRollup } from '../lib/helios';

vi.mock('../lib/helios', () => ({
  getStoryFeatureStories: vi.fn(),
  getStoryFeaturesRollup: vi.fn(),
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
