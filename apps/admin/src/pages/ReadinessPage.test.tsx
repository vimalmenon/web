import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import ReadinessPage from './ReadinessPage';
import { getBurndown, getReadiness } from '../lib/helios';

vi.mock('../lib/helios', () => ({
  getReadiness: vi.fn(),
  getBurndown: vi.fn(),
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

const emptyReadiness = {
  summary: { total: 0, ready: 0, needs_work: 0 },
  stories: [],
};

const emptyBurndown = {
  empty: true,
  remaining: 0,
  total: 0,
  points: [],
  start: null,
  end: null,
  completed: 0,
};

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
  vi.mocked(getBurndown).mockResolvedValue(emptyBurndown);
});

function renderPage() {
  render(
    <MemoryRouter>
      <ReadinessPage />
    </MemoryRouter>
  );
}

describe('ReadinessPage', () => {
  it('shows loading skeleton while the readiness fetch is pending', () => {
    vi.mocked(getReadiness).mockReturnValue(new Promise(() => {}));
    renderPage();

    expect(screen.getByText('Loading')).toBeTruthy();
  });

  it('shows the empty active-stories state', async () => {
    vi.mocked(getReadiness).mockResolvedValue(emptyReadiness);
    renderPage();

    expect(
      await screen.findByText(/No active stories in the backlog\. When the Product Owner adds/)
    ).toBeTruthy();
  });

  it('shows the New story and Refresh buttons', () => {
    vi.mocked(getReadiness).mockResolvedValue(emptyReadiness);
    renderPage();

    expect(screen.getByRole('button', { name: /New story/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Refresh/ })).toBeTruthy();
  });

  it('shows an error and retries the readiness fetch', async () => {
    vi.mocked(getReadiness).mockRejectedValueOnce(new Error('backend unavailable'));
    renderPage();

    expect(await screen.findByText('Could not reach the product-owner backend.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();

    vi.mocked(getReadiness).mockResolvedValue(emptyReadiness);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(
      await screen.findByText(/No active stories in the backlog\. When the Product Owner adds/)
    ).toBeTruthy();
  });
});
