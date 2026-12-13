import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import CreateStoryPage from './CreateStoryPage';
import { getFocus, suggestNext } from '../lib/helios';

vi.mock('../lib/helios', () => ({
  createStory: vi.fn(),
  createStoryFromInput: vi.fn(),
  decide: vi.fn(),
  decideNextStory: vi.fn(),
  getFocus: vi.fn(),
  getPoDigest: vi.fn(),
  setFocus: vi.fn(),
  suggestFocus: vi.fn(),
  suggestImprovements: vi.fn(),
  suggestNext: vi.fn(),
  suggestStory: vi.fn(),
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

const emptySuggestion = {
  recommendation: '',
  backlog: [],
  focus_mapped: true,
};

const successSuggestion = {
  recommendation: 'Build X',
  backlog: [],
  focus_mapped: true,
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
  vi.mocked(getFocus).mockResolvedValue(null);
});

function renderPage() {
  render(
    <MemoryRouter>
      <CreateStoryPage />
    </MemoryRouter>
  );
}

describe('CreateStoryPage', () => {
  it('shows loading skeleton while the next-story suggestion is pending', () => {
    vi.mocked(suggestNext).mockReturnValue(new Promise(() => {}));
    renderPage();

    expect(screen.getByText('Loading')).toBeTruthy();
  });

  it('shows the empty next-story recommendation state', async () => {
    vi.mocked(suggestNext).mockResolvedValue(emptySuggestion);
    renderPage();

    expect(await screen.findByText('No next-story recommendation is available.')).toBeTruthy();
  });

  it('shows an error and retries the next-story suggestion', async () => {
    vi.mocked(suggestNext).mockRejectedValueOnce(new Error('backend unavailable'));
    renderPage();

    expect(await screen.findByText('Could not reach the product-owner backend.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();

    vi.mocked(suggestNext).mockResolvedValue(successSuggestion);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('Build X')).toBeTruthy();
  });
});
