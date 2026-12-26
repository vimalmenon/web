import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import FeaturesPage from './FeaturesPage';
import * as activeProfile from '../lib/activeProfile';
import { getFeatures } from '../lib/features';
import type { FeatureCatalogEntry } from '../lib/features';
import { chooseSelectOption } from '../test/select';

vi.mock('../lib/features', () => ({
  getFeatures: vi.fn(),
  statusTone: (s: string) =>
    (({ live: 'success', beta: 'info', planned: 'warning' }) as Record<string, string>)[s] ??
    'neutral',
  FEATURE_STATUSES: ['live', 'beta', 'planned', 'deprecated'],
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
  vi.restoreAllMocks();
});

beforeEach(() => {
  vi.clearAllMocks();
});

function renderPage() {
  render(
    <MemoryRouter>
      <FeaturesPage />
    </MemoryRouter>
  );
}

function feature(overrides: Partial<FeatureCatalogEntry>): FeatureCatalogEntry {
  return {
    key: 'product-owner',
    name: 'Product Owner',
    description: 'Manage product work.',
    status: 'live',
    owning_agent: 'Product Owner',
    canonical_feature_key: 'Product Owner',
    aliases: [],
    docs_slug: 'product-owner',
    docs_title: null,
    routes: ['/product-owner/overview'],
    api_endpoints: ['GET /po/backlog'],
    done: 3,
    total: 5,
    last_updated: null,
    source: 'auto',
    ...overrides,
  };
}

describe('FeaturesPage', () => {
  it('shows the full catalog without profile filtering or scope notice', async () => {
    vi.spyOn(activeProfile, 'useOptionalActiveProfile').mockReturnValue({
      activeProfile: 'vimalmenon',
      serverActiveProfile: 'admin',
      profiles: [
        {
          name: 'vimalmenon',
          label: 'Vimal Menon',
          scope_text: '',
          in_scope: ['Oracle'],
          out_of_scope: [],
          created_at: null,
          updated_at: null,
        },
      ],
      allocations: { admin: 20, vimalmenon: 30, completeautomate: 50 },
      loading: false,
      error: null,
      fallbackNotice: null,
      setActiveProfile: vi.fn(),
      reload: vi.fn(),
    });
    vi.mocked(getFeatures).mockResolvedValue([
      feature({ name: 'Product Owner' }),
      feature({ key: 'oracle', name: 'Oracle' }),
    ]);
    renderPage();

    expect(await screen.findByText('Product Owner')).toBeTruthy();
    expect(screen.getByText('Oracle')).toBeTruthy();
    expect(screen.queryByText('Showing Vimal Menon')).toBeNull();
    expect(screen.queryByText(/All-profile totals/)).toBeNull();
    expect(screen.queryByText(/No features for/)).toBeNull();
    expect(getFeatures).toHaveBeenCalledWith();
  });

  it('shows loading skeleton while fetch is pending', () => {
    vi.mocked(getFeatures).mockReturnValue(new Promise(() => {}));
    renderPage();

    expect(screen.getByText('Loading')).toBeTruthy();
  });

  it('shows the empty state', async () => {
    vi.mocked(getFeatures).mockResolvedValue([]);
    renderPage();

    expect(await screen.findByText('No features recorded yet.')).toBeTruthy();
  });

  it('shows an error and retries the fetch', async () => {
    vi.mocked(getFeatures).mockRejectedValueOnce(new Error('backend unavailable'));
    renderPage();

    expect(await screen.findByText('Could not load the feature catalog.')).toBeTruthy();

    vi.mocked(getFeatures).mockResolvedValue([]);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('No features recorded yet.')).toBeTruthy();
  });

  it('renders one card per feature', async () => {
    vi.mocked(getFeatures).mockResolvedValue([
      feature({ name: 'Product Owner', status: 'live' }),
      feature({ key: 'oracle', name: 'Oracle', status: 'beta' }),
    ]);
    renderPage();

    expect(await screen.findByText('Product Owner')).toBeTruthy();
    expect(screen.getByText('Oracle')).toBeTruthy();
    expect(screen.getByText('live', { selector: 'span' })).toBeTruthy();
    expect(screen.getByText('beta', { selector: 'span' })).toBeTruthy();
  });

  it('filters by search', async () => {
    vi.mocked(getFeatures).mockResolvedValue([
      feature({ name: 'Product Owner' }),
      feature({ key: 'oracle', name: 'Oracle' }),
    ]);
    renderPage();

    await screen.findByText('Product Owner');
    fireEvent.change(screen.getByLabelText('Search features'), {
      target: { value: 'oracle' },
    });

    expect(screen.getByText('Oracle')).toBeTruthy();
    expect(screen.queryByText('Product Owner')).toBeNull();
  });

  it('filters by status', async () => {
    vi.mocked(getFeatures).mockResolvedValue([
      feature({ name: 'Product Owner', status: 'live' }),
      feature({ key: 'oracle', name: 'Oracle', status: 'beta' }),
    ]);
    renderPage();

    await screen.findByText('Product Owner');
    await chooseSelectOption(screen.getByRole('combobox', { name: 'Filter by status' }), 'beta');

    expect(screen.getByText('Oracle')).toBeTruthy();
    expect(screen.queryByText('Product Owner')).toBeNull();
  });
});
