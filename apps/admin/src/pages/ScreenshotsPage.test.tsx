import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addScreenshot,
  createStory,
  createStoryFromInput,
  deleteScreenshot,
  getDesignReviewHistory,
  getScreenshotImage,
  listDesignReviews,
  listScreenshots,
  runDesignerReview,
  suggestScreenshot,
} from '../lib/helios';
import ScreenshotsPage from './ScreenshotsPage';

vi.mock('../lib/helios', () => ({
  addScreenshot: vi.fn(),
  createStory: vi.fn(),
  createStoryFromInput: vi.fn(),
  deleteScreenshot: vi.fn(),
  getDesignReviewHistory: vi.fn(),
  getScreenshotImage: vi.fn(),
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
  source_url: null,
  viewport: 'desktop',
  scope: 'screen',
  created_at: '2026-01-01T00:00:00Z',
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
  vi.clearAllMocks();
  vi.mocked(listScreenshots).mockResolvedValue([screenshot]);
  vi.mocked(getScreenshotImage).mockResolvedValue('blob:fake-image');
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
  vi.restoreAllMocks();
});

describe('ScreenshotsPage', () => {
  it('renders the screenshot library', async () => {
    render(<ScreenshotsPage />);

    expect(await screen.findByText('Login')).toBeTruthy();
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
    let resolveImage!: (value: string) => void;
    vi.mocked(getScreenshotImage).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveImage = resolve;
      })
    );
    render(<ScreenshotsPage />);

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
