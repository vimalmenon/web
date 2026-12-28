import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import TraceabilityPage from './TraceabilityPage';
import { getTraceability } from '../lib/helios';
import type { Traceability } from '../lib/helios';

vi.mock('../lib/helios', () => ({
  getTraceability: vi.fn(),
}));

vi.mock('../lib/po', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/po')>()),
  storyProfile: () => null,
  DONE_STATES: new Set(['Done', 'Canceled']),
  STATE_TONE: {},
  PRIORITY_TONE: { 1: 'danger', 2: 'warning', 3: 'info', 4: 'neutral' },
  priorityLabel: (priority: number) => `Priority ${priority}`,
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

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
});

function renderPage() {
  render(
    <MemoryRouter>
      <TraceabilityPage />
    </MemoryRouter>
  );
}

describe('TraceabilityPage', () => {
  it('shows loading skeleton while the traceability fetch is pending', () => {
    vi.mocked(getTraceability).mockReturnValue(new Promise(() => {}));
    renderPage();

    expect(screen.getByText('Loading')).toBeTruthy();
  });

  it('shows the empty traceability state', async () => {
    vi.mocked(getTraceability).mockResolvedValue(null as unknown as Traceability);
    renderPage();

    expect(await screen.findByText('No traceability data is available.')).toBeTruthy();
  });

  it('shows profile labels without exposing story tag keys', async () => {
    vi.mocked(getTraceability).mockResolvedValue({
      epics: [],
      orphans: [
        {
          identifier: 'COM-1',
          title: 'Portfolio story',
          priority: null,
          state: 'Todo',
          labels: ['profile:vimalmenon', 'UI'],
          dependencies: [],
        },
      ],
      dependencies: [],
      shared_dependencies: [],
    });
    renderPage();

    expect(await screen.findByText('Profile: Vimal Menon')).toBeTruthy();
    expect(screen.getByText('UI')).toBeTruthy();
    expect(screen.queryByText('profile:vimalmenon')).toBeNull();
  });

  it('shows an error and retries the traceability fetch', async () => {
    vi.mocked(getTraceability).mockRejectedValueOnce(new Error('backend unavailable'));
    renderPage();

    expect(await screen.findByText('Could not reach the product-owner backend.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();

    vi.mocked(getTraceability).mockResolvedValue(null as unknown as Traceability);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('No traceability data is available.')).toBeTruthy();
  });

  it('applies accessible tones to the summary cards', async () => {
    vi.mocked(getTraceability).mockResolvedValue({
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
              dependencies: [],
            },
          ],
        },
      ],
      orphans: [],
      dependencies: [{ source: 'COM-1', target: 'COM-2', cross_epic: true }],
      shared_dependencies: [{ name: 'hestia', consumers: [], status: null }],
    });
    renderPage();

    await screen.findByText('Dependencies');

    expect(
      screen
        .getByText('Dependencies')
        .parentElement?.previousElementSibling?.className.includes('text-info')
    ).toBe(true);
    expect(
      screen
        .getByText('Shared infra')
        .parentElement?.previousElementSibling?.className.includes('text-badge-success')
    ).toBe(true);
  });

  it('shows dependency sequencing chains in build order', async () => {
    vi.mocked(getTraceability).mockResolvedValue({
      epics: [
        {
          identifier: 'COM-200',
          title: 'Epic',
          stories: [
            {
              identifier: 'COM-217',
              title: 'First',
              priority: null,
              state: null,
              labels: [],
              dependencies: [],
            },
            {
              identifier: 'COM-218',
              title: 'Second',
              priority: null,
              state: null,
              labels: [],
              dependencies: [],
            },
            {
              identifier: 'COM-219',
              title: 'Third',
              priority: null,
              state: null,
              labels: [],
              dependencies: [],
            },
          ],
        },
      ],
      orphans: [],
      dependencies: [
        { source: 'COM-218', target: 'COM-217', cross_epic: false },
        { source: 'COM-219', target: 'COM-218', cross_epic: true },
      ],
      shared_dependencies: [],
    });
    renderPage();

    expect(await screen.findByText('Dependency sequencing')).toBeTruthy();
    expect(screen.getAllByText('→').length).toBe(2);
    expect(screen.getByText(/COM-217 · First/)).toBeTruthy();
    expect(screen.getByText(/COM-218 · Second/)).toBeTruthy();
    expect(screen.getByText(/COM-219 · Third/)).toBeTruthy();
  });

  it('shows an empty state when there are no blocking dependencies', async () => {
    vi.mocked(getTraceability).mockResolvedValue({
      epics: [],
      orphans: [],
      dependencies: [],
      shared_dependencies: [],
    });
    renderPage();

    expect(await screen.findByText('No blocking dependencies defined.')).toBeTruthy();
  });

  it('shows sequencing, blocking, and priority indicators', async () => {
    vi.mocked(getTraceability).mockResolvedValue({
      epics: [
        {
          identifier: 'COM-200',
          title: 'Epic',
          stories: [
            {
              identifier: 'COM-217',
              title: 'First',
              priority: 3,
              state: null,
              labels: [],
              dependencies: [],
            },
            {
              identifier: 'COM-218',
              title: 'Second',
              priority: 3,
              state: null,
              labels: [],
              dependencies: [],
            },
          ],
        },
      ],
      orphans: [],
      dependencies: [{ source: 'COM-218', target: 'COM-217', cross_epic: false }],
      shared_dependencies: [],
    });
    renderPage();

    expect(await screen.findByText('Step 1')).toBeTruthy();
    expect(screen.getByText('Step 2')).toBeTruthy();
    expect(screen.getAllByText('→')).toHaveLength(1);
    expect(screen.getByText('Blocked by COM-217')).toBeTruthy();
    expect(screen.getByText('Blocks COM-218')).toBeTruthy();
    expect(screen.getAllByText('Priority 3').length).toBeGreaterThan(0);
    expect(screen.queryByText('Priority conflict')).toBeNull();
  });

  it('highlights priority conflicts at a glance', async () => {
    vi.mocked(getTraceability).mockResolvedValue({
      epics: [
        {
          identifier: 'COM-200',
          title: 'Epic',
          stories: [
            {
              identifier: 'COM-A',
              title: 'Urgent story',
              priority: 1,
              state: null,
              labels: [],
              dependencies: [],
            },
            {
              identifier: 'COM-B',
              title: 'Medium story',
              priority: 3,
              state: null,
              labels: [],
              dependencies: [],
            },
          ],
        },
      ],
      orphans: [],
      dependencies: [{ source: 'COM-A', target: 'COM-B', cross_epic: false }],
      shared_dependencies: [],
    });
    renderPage();

    const conflictStatus = (await screen.findByText(/1 priority conflict/)).closest(
      '[role="status"]'
    );
    expect(conflictStatus?.textContent).toMatch(/1 priority conflict/);
    expect(screen.getAllByText('Priority conflict').length).toBeGreaterThan(0);
    expect(
      screen.getByText(/COM-A \(Priority 1\) is blocked by COM-B \(Priority 3\)/)
    ).toBeTruthy();
    expect(screen.getByText('Dependency chain 1').parentElement?.parentElement?.className).toMatch(
      /border-danger|bg-danger/
    );
    expect(screen.getByText('Step 1')).toBeTruthy();
    expect(screen.getByText('Step 2')).toBeTruthy();
  });

  it('does not report higher-priority, equal, or unknown blockers as conflicts', async () => {
    vi.mocked(getTraceability).mockResolvedValue({
      epics: [
        {
          identifier: 'COM-200',
          title: 'Epic',
          stories: [
            {
              identifier: 'COM-A',
              title: 'Medium story',
              priority: 3,
              state: null,
              labels: [],
              dependencies: [],
            },
            {
              identifier: 'COM-B',
              title: 'Urgent blocker',
              priority: 1,
              state: null,
              labels: [],
              dependencies: [],
            },
            {
              identifier: 'COM-C',
              title: 'Unknown story',
              priority: null,
              state: null,
              labels: [],
              dependencies: [],
            },
            {
              identifier: 'COM-D',
              title: 'Low blocker',
              priority: 4,
              state: null,
              labels: [],
              dependencies: [],
            },
            {
              identifier: 'COM-E',
              title: 'Equal story',
              priority: 2,
              state: null,
              labels: [],
              dependencies: [],
            },
            {
              identifier: 'COM-F',
              title: 'Equal blocker',
              priority: 2,
              state: null,
              labels: [],
              dependencies: [],
            },
          ],
        },
      ],
      orphans: [],
      dependencies: [
        { source: 'COM-A', target: 'COM-B', cross_epic: false },
        { source: 'COM-C', target: 'COM-D', cross_epic: false },
        { source: 'COM-E', target: 'COM-F', cross_epic: false },
      ],
      shared_dependencies: [],
    });
    renderPage();

    expect(await screen.findByText('Dependency sequencing')).toBeTruthy();
    expect(screen.queryByText('Priority conflict')).toBeNull();
    expect(screen.queryByText(/Higher-priority stories are blocked/)).toBeNull();
  });

  it('shows blocking and conflict indicators on story rows', async () => {
    vi.mocked(getTraceability).mockResolvedValue({
      epics: [
        {
          identifier: 'COM-200',
          title: 'Epic',
          stories: [
            {
              identifier: 'COM-A',
              title: 'Urgent story',
              priority: 1,
              state: null,
              labels: [],
              dependencies: [],
            },
            {
              identifier: 'COM-B',
              title: 'Medium story',
              priority: 3,
              state: null,
              labels: [],
              dependencies: [],
            },
          ],
        },
      ],
      orphans: [],
      dependencies: [{ source: 'COM-A', target: 'COM-B', cross_epic: false }],
      shared_dependencies: [],
    });
    renderPage();

    expect(await screen.findByText('Blocked by 1')).toBeTruthy();
    expect(screen.getByText('Blocks 1')).toBeTruthy();
    expect(screen.getAllByText('Priority conflict').length).toBeGreaterThan(0);
  });

  it('renders and filters the epic-to-infrastructure dependency map', async () => {
    vi.mocked(getTraceability).mockResolvedValue({
      epics: [
        { identifier: 'COM-90', title: 'Admin observability', stories: [] },
        { identifier: 'COM-91', title: 'Billing', stories: [] },
      ],
      orphans: [],
      dependencies: [],
      shared_dependencies: [
        {
          name: 'Audit event schema',
          status: 'active',
          consumers: [
            { identifier: 'COM-90', title: 'Admin observability' },
            { identifier: 'COM-91', title: 'Billing' },
          ],
        },
        {
          name: 'Postgres',
          status: 'healthy',
          consumers: [{ identifier: 'COM-90', title: 'Admin observability' }],
        },
        {
          name: 'Redis',
          status: 'active',
          consumers: [{ identifier: 'COM-91', title: 'Billing' }],
        },
      ],
    });
    renderPage();

    expect(
      await screen.findByRole('heading', { name: 'Epic-to-infrastructure dependency map' })
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /COM-90/ }));

    expect(screen.getAllByText('Linked to COM-90')).toHaveLength(2);
    expect(screen.getAllByText('Postgres').length).toBeGreaterThan(0);
    expect(screen.getByText('Cross-system impact')).toBeTruthy();
    expect(screen.getByText(/Committing work on COM-90/)).toBeTruthy();
    expect(screen.queryByText('Redis')).toBeNull();
  });
});
