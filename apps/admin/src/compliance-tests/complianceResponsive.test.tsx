import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StoryRow } from '../components/ui/StoryRow';
import { Badge, Button, EmptyNote, ErrorNote, PageHeader } from './uiBarrel';
import ScopeAllocationProposals from '../components/ScopeAllocationProposals';
import FocusManagement from '../components/FocusManagement';
import { listAllocationProposals, listFocusAreas } from '../lib/oracle';
import FeaturesPage from '../pages/FeaturesPage';
import * as activeProfile from '../lib/activeProfile';
import { getFeatures, type FeatureCatalogEntry } from '../lib/features';

vi.mock('../lib/oracle', () => ({
  listAllocationProposals: vi.fn(),
  applyAllocationProposal: vi.fn(),
  rejectAllocationProposal: vi.fn(),
  listFocusAreas: vi.fn(),
  addFocusArea: vi.fn(),
  activateFocusArea: vi.fn(),
  deleteFocusArea: vi.fn(),
  clearActiveFocus: vi.fn(),
  deriveFocusAreas: vi.fn(),
}));

vi.mock('../lib/features', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/features')>();
  return { ...actual, getFeatures: vi.fn() };
});

afterEach(cleanup);
afterEach(() => {
  vi.restoreAllMocks();
});

function ensureMatchMedia() {
  if (typeof window.matchMedia === 'function') return;
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

function featureEntry(overrides: Partial<FeatureCatalogEntry> = {}): FeatureCatalogEntry {
  return {
    key: 'seo',
    name: 'SEO',
    description: 'Search visibility improvements.',
    status: 'live',
    owning_agent: 'SEO Agent',
    canonical_feature_key: 'SEO',
    aliases: [],
    docs_slug: 'seo',
    docs_title: null,
    routes: ['/seo'],
    api_endpoints: ['GET /api/v1/site-suggestions'],
    done: 2,
    total: 4,
    last_updated: null,
    source: 'auto',
    ...overrides,
  };
}

describe('responsive and accessible compliance components', () => {
  it('gives compliance action buttons touch targets and mobile stacking classes', () => {
    render(
      <>
        <ErrorNote onRetry={() => {}}>Could not load compliance results.</ErrorNote>
        <EmptyNote actions={<Button>Clear compliance filters</Button>}>
          No compliance findings
        </EmptyNote>
        <Button aria-label="Dismiss compliance finding">
          <span aria-hidden="true">x</span>
        </Button>
      </>
    );

    const retry = screen.getByRole('button', { name: 'Retry' });
    const clear = screen.getByRole('button', { name: 'Clear compliance filters' });
    const dismiss = screen.getByRole('button', { name: 'Dismiss compliance finding' });

    for (const button of [retry, clear, dismiss]) {
      expect(button.classList.contains('min-h-11')).toBe(true);
      expect(button.classList.contains('w-full')).toBe(true);
      expect(button.classList.contains('sm:w-auto')).toBe(true);
    }

    expect(dismiss.getAttribute('aria-label')).toBe('Dismiss compliance finding');
    expect(within(dismiss).getByText('x', { selector: 'span' }).getAttribute('aria-hidden')).toBe(
      'true'
    );
  });

  it('wraps long StoryRow titles and metadata badges without shrinking the structure badge', () => {
    const title =
      'A very long compliance story title that must wrap on narrow mobile viewports without overflowing';
    render(
      <StoryRow
        identifier="COM-11"
        title={title}
        structureCompliant={false}
        state="In Progress"
        priority={2}
        category="Compliance"
        createdBy="elara"
      />
    );

    const titleSpan = screen.getByText(title, { selector: 'span' });
    expect(titleSpan.classList.contains('break-words')).toBe(true);
    const titleParagraph = screen.getByText('COM-11').parentElement;
    expect(titleParagraph?.classList.contains('min-w-0')).toBe(true);
    expect(titleParagraph?.classList.contains('break-words')).toBe(true);
    expect(titleParagraph?.classList.contains('w-full')).toBe(true);

    const structureBadge = screen.getByText('Structure failed');
    expect(structureBadge.classList.contains('inline-flex')).toBe(true);
    expect(structureBadge.classList.contains('shrink-0')).toBe(true);
    expect(structureBadge.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    const detail = within(structureBadge).getByText(/story fails the structure check/, {
      selector: 'span',
    });
    expect(detail.classList.contains('sr-only')).toBe(true);

    for (const label of ['In Progress', 'High', 'Compliance', 'Created by elara']) {
      const badge = screen.getByText(label);
      expect(badge.classList.contains('max-w-full')).toBe(true);
      expect(badge.classList.contains('wrap-anywhere')).toBe(true);
      expect(badge.classList.contains('shrink-0')).toBe(false);
    }

    const badges = screen.getByText('Compliance').parentElement;
    expect(badges?.classList.contains('flex-wrap')).toBe(true);
    expect(badges?.classList.contains('min-w-0')).toBe(true);
    expect(badges?.classList.contains('break-words')).toBe(true);
  });

  it('keeps default badges from shrinking and lets wrap badges break anywhere', () => {
    render(
      <>
        <Badge>Status</Badge>
        <Badge wrap>Structure failed</Badge>
      </>
    );

    const defaultBadge = screen.getByText('Status');
    expect(defaultBadge.classList.contains('shrink-0')).toBe(true);
    expect(defaultBadge.classList.contains('wrap-anywhere')).toBe(false);

    const wrapBadge = screen.getByText('Structure failed');
    expect(wrapBadge.classList.contains('max-w-full')).toBe(true);
    expect(wrapBadge.classList.contains('wrap-anywhere')).toBe(true);
    expect(wrapBadge.classList.contains('shrink-0')).toBe(false);
  });

  it('stacks compliance state containers on mobile and lays them out in rows at sm', () => {
    render(<ErrorNote onRetry={() => {}}>Could not load compliance results.</ErrorNote>);
    const alert = screen.getByRole('alert');
    expect(alert.classList.contains('flex-col')).toBe(true);
    expect(alert.classList.contains('sm:flex-row')).toBe(true);

    render(
      <EmptyNote actions={<Button>Clear compliance filters</Button>}>
        No compliance findings
      </EmptyNote>
    );
    const actions = screen.getByRole('button', { name: 'Clear compliance filters' }).parentElement;
    expect(actions?.classList.contains('flex-col')).toBe(true);
    expect(actions?.classList.contains('sm:flex-row')).toBe(true);
  });

  it('wraps long compliance PageHeader headings', () => {
    render(
      <PageHeader
        title="Compliance overview with a very long title that must wrap"
        description="Owner compliance status"
      />
    );

    const heading = screen.getByRole('heading', { name: /Compliance overview/ });
    expect(heading.classList.contains('break-words')).toBe(true);
    expect(heading.parentElement?.classList.contains('min-w-0')).toBe(true);
  });

  it('gives proposal surface action buttons min-h-11 touch targets with mobile stacking', async () => {
    vi.mocked(listAllocationProposals).mockResolvedValue([
      {
        id: 'proposal-1',
        status: 'pending',
        proposed: { admin: 25, vimalmenon: 25, completeautomate: 50 },
        current: { admin: 20, vimalmenon: 30, completeautomate: 50 },
        rationale: 'Shift allocation toward Admin based on current signals.',
        signal_snapshot: {
          admin: { open_volume: 8 },
          vimalmenon: { open_volume: 1 },
          completeautomate: { open_volume: 2 },
          unattributed: 3,
        },
        actor: 'oracle',
        created_at: '2026-12-15T12:00:00Z',
        updated_at: null,
      },
    ]);

    render(<ScopeAllocationProposals isAdmin onApplied={vi.fn()} />);

    const applyButton = await screen.findByRole('button', { name: 'Apply' });
    const rejectButton = await screen.findByRole('button', { name: 'Reject' });

    for (const button of [applyButton, rejectButton]) {
      expect(button.classList.contains('min-h-11')).toBe(true);
      expect(button.classList.contains('w-full')).toBe(true);
      expect(button.classList.contains('sm:w-auto')).toBe(true);
    }
  });
});

describe('feature flow without profile scope', () => {
  it('renders the feature flow when profile scope is omitted', async () => {
    ensureMatchMedia();
    vi.spyOn(activeProfile, 'useOptionalActiveProfile').mockReturnValue(null);
    vi.mocked(getFeatures).mockResolvedValue([
      featureEntry(),
      featureEntry({
        key: 'product-owner',
        name: 'Product Owner',
        canonical_feature_key: 'Product Owner',
        routes: ['/product-owner/overview'],
        api_endpoints: ['GET /po/backlog'],
      }),
    ]);

    render(
      <MemoryRouter>
        <FeaturesPage />
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Features' })).toBeTruthy();
    expect(await screen.findByText('SEO')).toBeTruthy();
    expect(screen.getByText('Product Owner')).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: 'SEO completion' })).toBeTruthy();
    expect(screen.getByRole('link', { name: '/seo' }).getAttribute('href')).toBe('/seo');
    expect(getFeatures).toHaveBeenCalledWith('admin');
    expect(screen.getByText('Showing Admin')).toBeTruthy();
  });

  it('keeps existing scope-present feature flow filtering working', async () => {
    ensureMatchMedia();
    vi.spyOn(activeProfile, 'useOptionalActiveProfile').mockReturnValue({
      activeProfile: 'completeautomate',
      serverActiveProfile: 'completeautomate',
      profiles: [
        {
          name: 'completeautomate',
          label: 'Complete Automate',
          scope_text: '',
          in_scope: ['SEO'],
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
      featureEntry(),
      featureEntry({
        key: 'product-owner',
        name: 'Product Owner',
        canonical_feature_key: 'Product Owner',
        routes: ['/product-owner/overview'],
      }),
    ]);

    render(
      <MemoryRouter>
        <FeaturesPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('SEO')).toBeTruthy();
    expect(screen.queryByText('Product Owner')).toBeNull();
    expect(getFeatures).toHaveBeenCalledWith('completeautomate');
    expect(screen.getByText('Showing Complete Automate')).toBeTruthy();
  });
});

describe('feature form responsive action buttons', () => {
  it('gives the feature form action buttons min-h-11 touch targets and mobile-first width classes', async () => {
    ensureMatchMedia();
    vi.mocked(listFocusAreas).mockResolvedValue({
      focuses: ['Feature A'],
      active: 'Feature A',
      features: {},
    });
    vi.mocked(getFeatures).mockResolvedValue([featureEntry()]);

    render(<FocusManagement profiles={[{ name: 'admin' }]} activeProfile="admin" />);

    const derive = await screen.findByRole('button', { name: 'Derive from business intent' });
    const clear = await screen.findByRole('button', { name: 'Clear active focus' });
    const add = screen.getByRole('button', { name: 'Add' });

    for (const button of [derive, clear, add]) {
      expect(button.classList.contains('min-h-11')).toBe(true);
      expect(button.classList.contains('w-full')).toBe(true);
      expect(button.classList.contains('sm:w-auto')).toBe(true);
    }

    fireEvent.click(clear);
    const confirmClear = await screen.findByRole('button', {
      name: 'Confirm clear active focus?',
    });
    const cancel = screen.getByRole('button', { name: 'Cancel' });

    for (const button of [confirmClear, cancel]) {
      expect(button.classList.contains('min-h-11')).toBe(true);
      expect(button.classList.contains('w-full')).toBe(true);
      expect(button.classList.contains('sm:w-auto')).toBe(true);
    }
  });
});
