import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StoryRow } from '../components/ui/StoryRow';
import { Badge, Button, EmptyNote, ErrorNote, PageHeader } from './uiBarrel';
import ScopeAllocationProposals from '../components/ScopeAllocationProposals';
import FocusManagement from '../components/FocusManagement';
import {
  activateFocusArea,
  addFocusArea,
  applyAllocationProposal,
  clearActiveFocus,
  deleteFocusArea,
  deriveFocusAreas,
  listAllocationProposals,
  listFocusAreas,
  rejectAllocationProposal,
  type AllocationProposal,
} from '../lib/oracle';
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

  it('gives interactive Badge chips min-h-11 touch targets with mobile stacking', () => {
    render(
      <Badge interactive onClick={() => {}}>
        Dismiss filter
      </Badge>
    );

    const badge = screen.getByRole('button', { name: 'Dismiss filter' });
    expect(badge.classList.contains('min-h-11')).toBe(true);
    expect(badge.classList.contains('w-full')).toBe(true);
    expect(badge.classList.contains('sm:w-auto')).toBe(true);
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

function allocationProposal(overrides: Partial<AllocationProposal> = {}): AllocationProposal {
  return {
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
    ...overrides,
  } as AllocationProposal;
}

describe('allocation proposal surfaces', () => {
  it('renders nothing and does not fetch for non-admin viewers', () => {
    vi.mocked(listAllocationProposals).mockClear();

    render(<ScopeAllocationProposals isAdmin={false} onApplied={vi.fn()} />);

    expect(screen.queryByText('Pending allocation proposals')).toBeNull();
    expect(listAllocationProposals).not.toHaveBeenCalled();
  });

  it('shows loading, Error and string-error states, and the empty state', async () => {
    vi.mocked(listAllocationProposals).mockRejectedValueOnce(new Error('Network down'));
    const first = render(<ScopeAllocationProposals isAdmin onApplied={vi.fn()} />);

    expect(screen.getByText('Loading')).toBeTruthy();
    expect(await screen.findByText('Network down')).toBeTruthy();
    first.unmount();

    vi.mocked(listAllocationProposals).mockRejectedValueOnce('raw failure');
    const second = render(<ScopeAllocationProposals isAdmin onApplied={vi.fn()} />);
    expect(await screen.findByText('Failed to load allocation proposals.')).toBeTruthy();
    second.unmount();

    vi.mocked(listAllocationProposals).mockResolvedValue([]);
    render(<ScopeAllocationProposals isAdmin onApplied={vi.fn()} />);
    expect(await screen.findByText('No pending allocation proposals.')).toBeTruthy();
  });

  it('applies a proposal with busy label and invokes onApplied', async () => {
    let resolveApply: (() => void) | undefined;
    vi.mocked(listAllocationProposals).mockResolvedValue([allocationProposal()]);
    const appliedProposal = allocationProposal();
    vi.mocked(applyAllocationProposal).mockImplementation(
      () =>
        new Promise<AllocationProposal>((resolve) => {
          resolveApply = () => resolve(appliedProposal);
        })
    );
    const onApplied = vi.fn().mockResolvedValue(undefined);

    render(<ScopeAllocationProposals isAdmin onApplied={onApplied} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Apply' }));

    expect(await screen.findByRole('button', { name: 'Applying…' })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Applying…' }).getAttribute('disabled')
    ).not.toBeNull();
    resolveApply?.();

    await waitFor(() => expect(onApplied).toHaveBeenCalledOnce());
    expect(await screen.findByText('No pending allocation proposals.')).toBeTruthy();
  });

  it('rejects a proposal with busy label and removes it from the list', async () => {
    let resolveReject: (() => void) | undefined;
    const rejectedProposal = allocationProposal({ id: 'proposal-reject' });
    vi.mocked(listAllocationProposals).mockResolvedValue([rejectedProposal]);
    vi.mocked(rejectAllocationProposal).mockImplementation(
      () =>
        new Promise<AllocationProposal>((resolve) => {
          resolveReject = () => resolve(rejectedProposal);
        })
    );

    render(<ScopeAllocationProposals isAdmin onApplied={vi.fn()} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Reject' }));

    expect(await screen.findByRole('button', { name: 'Rejecting…' })).toBeTruthy();
    resolveReject?.();

    expect(await screen.findByText('No pending allocation proposals.')).toBeTruthy();
  });

  it('shows apply and reject errors while keeping the proposal list', async () => {
    vi.mocked(listAllocationProposals).mockResolvedValue([
      allocationProposal({ id: 'proposal-error' }),
    ]);
    vi.mocked(applyAllocationProposal).mockRejectedValueOnce(new Error('apply failed'));

    render(<ScopeAllocationProposals isAdmin onApplied={vi.fn()} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Apply' }));
    expect(await screen.findByText('apply failed')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Apply' })).toBeTruthy();

    vi.mocked(rejectAllocationProposal).mockRejectedValueOnce('reject failed');
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
    expect(await screen.findByText('Failed to reject allocation proposal.')).toBeTruthy();
  });

  it('renders signal summaries for valid, missing, non-object, and invalid fields', async () => {
    vi.mocked(listAllocationProposals).mockResolvedValue([
      allocationProposal({
        id: 'proposal-signals',
        current: { admin: 20, vimalmenon: 50, completeautomate: 30 },
        proposed: { admin: 20, vimalmenon: 20, completeautomate: 60 },
        signal_snapshot: {
          admin: { open_volume: 'not-a-number' },
          vimalmenon: null,
          completeautomate: 'bad-signal',
          unattributed: 'nope',
        },
      }),
      allocationProposal({
        id: 'proposal-two',
        signal_snapshot: {
          admin: { open_volume: 4 },
          vimalmenon: { open_volume: 2 },
          completeautomate: { open_volume: 0 },
          unattributed: 5,
        },
      }),
    ]);

    render(<ScopeAllocationProposals isAdmin onApplied={vi.fn()} />);

    expect(await screen.findByText('+30')).toBeTruthy();
    expect(screen.getByText('-30')).toBeTruthy();
    expect(screen.getByText('+5')).toBeTruthy();
    expect(screen.getByText('-5')).toBeTruthy();
    expect(
      screen.getByText(
        'Admin 4 open · Vimal Menon 2 open · Complete Automate 0 open · 5 unattributed'
      )
    ).toBeTruthy();
  });
});

describe('focus management interactions', () => {
  it('drives derive, activate, delete confirm/cancel, clear confirm/cancel and add flows', async () => {
    ensureMatchMedia();
    vi.mocked(listFocusAreas).mockResolvedValue({
      focuses: ['Product', 'Sales'],
      active: 'Product',
      features: { Product: 'Feature A' },
      inherited: false,
      version: 2,
      fallback: undefined,
    });
    vi.mocked(getFeatures).mockResolvedValue([featureEntry({ name: 'Feature A' })]);
    vi.mocked(deriveFocusAreas).mockResolvedValue({
      focuses: ['Product'],
      active: 'Product',
      features: { Product: 'Feature A' },
      inherited: false,
      version: 3,
      fallback: undefined,
    });
    vi.mocked(activateFocusArea).mockResolvedValue({
      focuses: ['Product', 'Sales'],
      active: 'Sales',
      features: { Product: 'Feature A' },
      inherited: false,
      version: 2,
      fallback: undefined,
    });
    vi.mocked(deleteFocusArea).mockResolvedValue({
      focuses: ['Sales'],
      active: 'Sales',
      features: {},
      inherited: false,
      version: 2,
      fallback: undefined,
    });
    vi.mocked(clearActiveFocus).mockResolvedValue({
      focuses: ['Sales'],
      active: null,
      features: {},
      inherited: false,
      version: 2,
      fallback: undefined,
    });
    vi.mocked(addFocusArea).mockResolvedValue({
      focuses: ['Sales', 'Prod'],
      active: 'Sales',
      features: {},
      inherited: false,
      version: 2,
      fallback: undefined,
    });

    render(
      <FocusManagement profiles={[{ name: 'admin', label: 'Admin' }]} activeProfile="admin" />
    );

    expect(await screen.findByText('v2')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Sales' }));
    await waitFor(() =>
      expect(activateFocusArea).toHaveBeenCalledWith('Sales', undefined, 'admin')
    );

    fireEvent.click(screen.getByRole('button', { name: 'Derive from business intent' }));
    await waitFor(() => expect(deriveFocusAreas).toHaveBeenCalledWith('admin'));

    fireEvent.click(await screen.findByRole('button', { name: 'Delete Product' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel delete Product' }));
    expect(screen.getByRole('button', { name: 'Delete Product' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Delete Product' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm delete Product' }));
    await waitFor(() => expect(deleteFocusArea).toHaveBeenCalledWith('Product', 'admin'));

    fireEvent.click(await screen.findByRole('button', { name: 'Clear active focus' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear active focus' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Confirm clear active focus?' }));
    await waitFor(() => expect(clearActiveFocus).toHaveBeenCalledWith('admin'));

    const input = screen.getByLabelText('Focus area name');
    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(screen.getByText('Focus name is required.')).toBeTruthy();

    fireEvent.change(input, { target: { value: 'sales' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(screen.getByText("Focus 'sales' already exists.")).toBeTruthy();

    fireEvent.change(input, { target: { value: 'Sale' } });
    expect(screen.getByText(/Similar to 'Sales'/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(addFocusArea).toHaveBeenCalledWith('Sale', null, 'admin'));
  });

  it('shows loading, error, empty and inherited states', async () => {
    ensureMatchMedia();
    vi.mocked(getFeatures).mockResolvedValue([]);
    vi.mocked(listFocusAreas).mockRejectedValueOnce(new Error('load failed'));
    const first = render(<FocusManagement />);

    expect(screen.getByText('Loading')).toBeTruthy();
    expect(await screen.findByText('Could not load focus areas.')).toBeTruthy();
    first.unmount();

    vi.mocked(listFocusAreas).mockResolvedValue({
      focuses: [],
      active: null,
      features: {},
      inherited: true,
      version: 2,
      fallback: { focuses: ['Global Focus'], active: null, features: {} },
    });
    const second = render(<FocusManagement profiles={[]} />);

    expect(await screen.findByText('No focus areas yet.')).toBeTruthy();
    expect(screen.getByText('Global fallback (1)')).toBeTruthy();
    expect(screen.getByText(/Using the global fallback focus areas/)).toBeTruthy();
    second.unmount();

    vi.mocked(listFocusAreas).mockResolvedValue({
      focuses: ['Global Focus'],
      active: 'Global Focus',
      features: {},
      inherited: true,
      version: 2,
      fallback: { focuses: ['Global Focus'], active: 'Global Focus', features: {} },
    });
    render(<FocusManagement profiles={[]} activeProfile="unknown" />);

    expect(await screen.findByText('Global Focus')).toBeTruthy();
    expect(screen.getByText('Active')).toBeTruthy();
    expect(screen.getByText('No feature mapped')).toBeTruthy();
    const deleteButton = screen.getByRole('button', { name: 'Delete Global Focus' });
    expect(deleteButton.getAttribute('disabled')).not.toBeNull();
    expect(deleteButton.getAttribute('title')).toContain('Inherited from global fallback');
  });
});
