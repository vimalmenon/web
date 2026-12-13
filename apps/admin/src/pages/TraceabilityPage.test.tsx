import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import TraceabilityPage from './TraceabilityPage';
import { getTraceability } from '../lib/helios';
import type { Traceability } from '../lib/helios';

vi.mock('../lib/helios', () => ({
  getTraceability: vi.fn(),
}));

vi.mock('../lib/po', () => ({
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
        .parentElement?.previousElementSibling?.className.includes('text-success-dark')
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
});
