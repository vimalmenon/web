import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { chooseSelectOption } from '../test/select';
import {
  addScreenshot,
  createStory,
  createStoryFromInput,
  deleteScreenshot,
  getDesignReviewHistory,
  getScreenshotImage,
  getScreenshotSuggestions,
  listDesignReviews,
  listScreenshots,
  runDesignerReview,
  suggestScreenshot,
  type CaptureSuggestionsResponse,
} from '../lib/helios';
import { focusOracle } from '../lib/oracle';
import ScreenshotsPage from './ScreenshotsPage';

vi.mock('../lib/helios', () => ({
  addScreenshot: vi.fn(),
  createStory: vi.fn(),
  createStoryFromInput: vi.fn(),
  deleteScreenshot: vi.fn(),
  getDesignReviewHistory: vi.fn(),
  getScreenshotImage: vi.fn(),
  getScreenshotSuggestions: vi.fn(),
  listDesignReviews: vi.fn(),
  listScreenshots: vi.fn(),
  runDesignerReview: vi.fn(),
  suggestScreenshot: vi.fn(),
}));

vi.mock('../lib/oracle', () => ({
  focusOracle: vi.fn(),
}));

const screenshot = {
  id: 's1',
  name: 'x.png',
  scene: 'Login',
  website: 'admin',
  s3_key: 'images/x.png',
  url: 'http://atlas/bytes?name=x.png',
  source_url: 'https://example.com/login',
  viewport: 'desktop',
  scope: 'screen',
  created_at: '2026-01-01T00:00:00Z',
  capture_status: 'done',
};

const persistedSuggestions: CaptureSuggestionsResponse = {
  screenshot_id: 's1',
  status: 'done',
  suggestions: [
    {
      title: 'Persisted fix',
      description: 'Fix contrast',
      severity: 'high',
      component: 'Badge',
      standard: 'Contrast',
    },
  ],
  error: null,
  warnings: [],
  standards_article: 'design-standards',
  persisted: true,
  persist_error: null,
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

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(listScreenshots).mockResolvedValue([screenshot]);
  vi.mocked(getScreenshotImage).mockResolvedValue('blob:fake-image');
  vi.mocked(getScreenshotSuggestions).mockResolvedValue(null);
  vi.mocked(deleteScreenshot).mockResolvedValue();
  vi.mocked(listDesignReviews).mockResolvedValue([]);
  vi.mocked(getDesignReviewHistory).mockResolvedValue([]);
  vi.mocked(runDesignerReview).mockResolvedValue({
    reviewed: 0,
    created: 0,
    updated: 0,
    skipped: 0,
    failed: 0,
    results: [],
    errors: [],
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('ScreenshotsPage', () => {
  it('renders the screen context, thumbnail and status for a capture', async () => {
    render(<ScreenshotsPage />);

    const card = within(await screen.findByRole('listitem'));
    expect(card.getByText('Login')).toBeTruthy();
    expect(card.getByText(/^Admin · /)).toBeTruthy();
    expect(card.getByText('desktop')).toBeTruthy();
    expect(card.getByText('Full screen')).toBeTruthy();
    expect(card.getByText('Capture: done')).toBeTruthy();
    expect(card.getByRole('link', { name: 'https://example.com/login' }).getAttribute('href')).toBe(
      'https://example.com/login'
    );
    expect(await card.findByRole('img', { name: 'Login preview' })).toBeTruthy();
  });

  it('shows pending and failed captures without requesting missing images', async () => {
    vi.mocked(listScreenshots).mockResolvedValue([
      { ...screenshot, scene: 'Queued page', url: null, capture_status: 'pending' },
      {
        ...screenshot,
        id: 's2',
        scene: 'Broken page',
        url: null,
        capture_status: 'failed',
        capture_error: 'BackoffLimitExceeded: bad url',
      },
    ]);
    render(<ScreenshotsPage />);

    expect(await screen.findByText('Queued page')).toBeTruthy();
    expect(screen.getByText('Broken page')).toBeTruthy();
    expect(screen.getByText('Capture: pending')).toBeTruthy();
    expect(screen.getByText('Capture: failed')).toBeTruthy();
    expect(screen.getByText('Capture error: BackoffLimitExceeded: bad url')).toBeTruthy();
    expect(screen.getByLabelText('No image for Queued page')).toBeTruthy();
    expect(screen.getByLabelText('No image for Broken page')).toBeTruthy();
    expect(screen.queryByRole('img', { name: /preview/ })).toBeNull();
    expect(getScreenshotImage).not.toHaveBeenCalled();
  });

  it('shows a preview placeholder if the thumbnail cannot be fetched', async () => {
    vi.mocked(getScreenshotImage).mockRejectedValueOnce(new Error('image unavailable'));
    render(<ScreenshotsPage />);

    expect(await screen.findByLabelText('Preview unavailable for Login')).toBeTruthy();
    expect(screen.queryByRole('img', { name: 'Login preview' })).toBeNull();
  });

  it('handles an unreadable thumbnail and releases its object URL on unmount', async () => {
    const revoke = vi.fn();
    vi.stubGlobal(
      'URL',
      class extends URL {
        static revokeObjectURL = revoke;
      }
    );
    const { unmount } = render(<ScreenshotsPage />);

    fireEvent.error(await screen.findByRole('img', { name: 'Login preview' }));
    expect(screen.getByLabelText('Preview unavailable for Login')).toBeTruthy();

    unmount();
    expect(revoke).toHaveBeenCalledWith('blob:fake-image');
  });

  it('shows persisted suggestions and their actions without a manual review', async () => {
    vi.mocked(getScreenshotSuggestions).mockResolvedValue(persistedSuggestions);
    render(<ScreenshotsPage />);

    expect(await screen.findByText('Persisted fix')).toBeTruthy();
    expect(screen.getByText('Fix contrast')).toBeTruthy();
    expect(screen.getByText('high')).toBeTruthy();
    expect(screen.getByText('Badge')).toBeTruthy();
    expect(screen.getByText('Standard: Contrast')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Send to PO' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Send to Oracle' })).toBeTruthy();
    expect(getScreenshotSuggestions).toHaveBeenCalledWith('s1');
    expect(suggestScreenshot).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Create story' }));
    await waitFor(() =>
      expect(createStory).toHaveBeenCalledWith(
        'Persisted fix',
        'Fix contrast\n\nSeverity: high\nComponent: Badge\nStandard: Contrast',
        1
      )
    );
  });

  it('shows a recorded suggestion failure', async () => {
    vi.mocked(getScreenshotSuggestions).mockResolvedValue({
      ...persistedSuggestions,
      status: 'failed',
      suggestions: [],
      error: 'vision analysis failed: offline',
      warnings: ['vision analysis failed: offline'],
    });
    render(<ScreenshotsPage />);

    expect(
      await screen.findByText('Suggestions unavailable: vision analysis failed: offline')
    ).toBeTruthy();
    expect(screen.queryByText(/No UI\/UX suggestions/)).toBeNull();
  });

  it('sends a persisted suggestion to Oracle', async () => {
    vi.mocked(getScreenshotSuggestions).mockResolvedValue(persistedSuggestions);
    vi.mocked(focusOracle).mockResolvedValue({
      action: 'focus',
      target: '',
      clarifying_question: '',
      focused: [],
      defocused: [],
    });
    render(<ScreenshotsPage />);

    fireEvent.click(await screen.findByRole('button', { name: 'Send to Oracle' }));
    expect(await screen.findByRole('button', { name: 'Shared ✓' })).toBeTruthy();
    expect(focusOracle).toHaveBeenCalledWith(
      'UX review: Persisted fix (high) — Fix contrast\nComponent: Badge\nStandard: Contrast'
    );
  });

  it('distinguishes an empty persisted review from a failure', async () => {
    vi.mocked(getScreenshotSuggestions).mockResolvedValue({
      ...persistedSuggestions,
      suggestions: [],
    });
    render(<ScreenshotsPage />);

    expect(await screen.findByText('No UI/UX suggestions for this capture yet.')).toBeTruthy();
  });

  it('shows the library loading state until screenshots arrive', async () => {
    let resolveList!: (records: (typeof screenshot)[]) => void;
    vi.mocked(listScreenshots).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveList = resolve;
      })
    );
    render(<ScreenshotsPage />);

    expect(
      screen.getByRole('status', { name: 'Loading screenshots' }).getAttribute('aria-busy')
    ).toBe('true');
    expect(screen.queryByText(/No screenshots yet/)).toBeNull();

    resolveList([screenshot]);
    expect(await screen.findByText('Login')).toBeTruthy();
    expect(screen.queryByRole('status', { name: 'Loading screenshots' })).toBeNull();
  });

  it('shows a next action for an empty library', async () => {
    vi.mocked(listScreenshots).mockResolvedValue([]);
    render(<ScreenshotsPage />);

    expect(await screen.findByText(/No screenshots yet/)).toBeTruthy();
    expect(screen.getByText(/Add a URL or upload an image above/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Refresh' })).toBeTruthy();
  });

  it('shows a service error instead of an empty library', async () => {
    vi.mocked(listScreenshots).mockRejectedValue(new Error('offline'));
    render(<ScreenshotsPage />);

    expect(await screen.findByText('Could not reach the screenshots service.')).toBeTruthy();
    expect(screen.queryByText(/No screenshots yet/)).toBeNull();
    expect(screen.queryByRole('status', { name: 'Loading screenshots' })).toBeNull();
  });

  it('labels the website, capture scope and viewport filter controls', async () => {
    render(<ScreenshotsPage />);

    const website = screen.getByRole('combobox', { name: 'Website' });
    const scope = screen.getByRole('combobox', { name: 'Capture scope' });
    const viewport = screen.getByRole('combobox', { name: 'Filter by viewport' });
    expect(viewport).toHaveTextContent('All viewports');
    await chooseSelectOption(website, 'Complete Automate');
    await chooseSelectOption(scope, 'Component only');
    expect(website).toHaveTextContent('Complete Automate');
    expect(scope).toHaveTextContent('Component only');

    const user = userEvent.setup();
    await user.click(viewport);
    expect(screen.getByRole('option', { name: 'All viewports', selected: true })).toBeVisible();
    await user.click(screen.getByRole('option', { name: 'mobile' }));
    await waitFor(() =>
      expect(listScreenshots).toHaveBeenLastCalledWith({ page: '', viewport: 'mobile', since: '' })
    );
    expect(await screen.findByRole('img', { name: 'Login preview' })).toBeTruthy();
  });

  it('renders the Designer agent and design wiki section', async () => {
    render(<ScreenshotsPage />);

    expect(await screen.findByRole('heading', { name: 'Designer agent' })).toBeTruthy();
    expect(
      await screen.findByText(
        'No design reviews yet. Run the Designer agent to review the screenshot library.'
      )
    ).toBeTruthy();
  });

  it('views a screenshot in the modal', async () => {
    render(<ScreenshotsPage />);

    fireEvent.click(await screen.findByRole('button', { name: 'View' }));

    await waitFor(() => expect(getScreenshotImage).toHaveBeenCalledWith('s1'));
    expect(await screen.findByRole('img', { name: 'Screenshot' })).toBeTruthy();
  });

  it('shows the shared Skeleton while the screenshot image loads, then the image', async () => {
    render(<ScreenshotsPage />);
    await screen.findByRole('img', { name: 'Login preview' });

    let resolveImage!: (value: string) => void;
    vi.mocked(getScreenshotImage).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveImage = resolve;
      })
    );
    fireEvent.click(await screen.findByRole('button', { name: 'View' }));

    const skeleton = screen.getByRole('status', { name: 'Loading screenshot' });
    expect(skeleton.getAttribute('aria-busy')).toBe('true');
    expect(screen.queryByText('Loading…')).toBeNull();

    resolveImage('blob:fake-image');
    expect(await screen.findByRole('img', { name: 'Screenshot' })).toBeTruthy();
  });

  it('deletes a screenshot after confirmation', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<ScreenshotsPage />);

    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(deleteScreenshot).toHaveBeenCalledWith('s1'));
  });

  it('shows an error and refreshes when deletion fails', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    vi.mocked(deleteScreenshot).mockRejectedValueOnce(new Error('gone'));
    render(<ScreenshotsPage />);
    const initialCalls = vi.mocked(listScreenshots).mock.calls.length;

    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('Could not reach the screenshots service.')).toBeTruthy();
    await waitFor(() =>
      expect(vi.mocked(listScreenshots).mock.calls.length).toBeGreaterThan(initialCalls)
    );
  });

  it('renders suggestions after review', async () => {
    vi.mocked(suggestScreenshot).mockResolvedValue({
      screenshot_id: 's1',
      standards_article: 'design-standards',
      suggestions: [
        {
          title: 'Use Badge',
          description: 'Replace the pill',
          severity: 'medium',
          component: 'Badge',
          standard: '',
        },
      ],
      warnings: [],
    });
    render(<ScreenshotsPage />);

    fireEvent.click(await screen.findByRole('button', { name: 'Review' }));

    expect(await screen.findByText('Use Badge')).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Create story' })).toBeTruthy();
  });

  it('creates a story from a suggestion', async () => {
    vi.mocked(suggestScreenshot).mockResolvedValue({
      screenshot_id: 's1',
      standards_article: 'design-standards',
      suggestions: [
        {
          title: 'Use Badge',
          description: 'Replace the pill',
          severity: 'medium',
          component: 'Badge',
          standard: '',
        },
      ],
      warnings: [],
    });
    render(<ScreenshotsPage />);

    fireEvent.click(await screen.findByRole('button', { name: 'Review' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Create story' }));

    await waitFor(() => expect(createStory).toHaveBeenCalled());
  });

  it('sends a suggestion to the PO', async () => {
    vi.mocked(suggestScreenshot).mockResolvedValue({
      screenshot_id: 's1',
      standards_article: 'design-standards',
      suggestions: [
        {
          title: 'Use Badge',
          description: 'Replace the pill',
          severity: 'medium',
          component: 'Badge',
          standard: '',
        },
      ],
      warnings: [],
    });
    render(<ScreenshotsPage />);

    fireEvent.click(await screen.findByRole('button', { name: 'Review' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Send to PO' }));

    await waitFor(() => expect(createStoryFromInput).toHaveBeenCalled());
  });

  it('uploads a screenshot', async () => {
    render(<ScreenshotsPage />);

    fireEvent.change(screen.getByLabelText('Scene'), { target: { value: 'Login' } });
    fireEvent.change(screen.getByLabelText('…or URL'), {
      target: { value: 'https://example.com' },
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Save screenshot' }));

    await waitFor(() => expect(addScreenshot).toHaveBeenCalled());
  });
});
