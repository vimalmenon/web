import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getDesignReviewHistory, listDesignReviews, runDesignerReview } from '../lib/helios';
import DesignWikiSection from './DesignWikiSection';

vi.mock('../lib/helios', () => ({
  getDesignReviewHistory: vi.fn(),
  listDesignReviews: vi.fn(),
  runDesignerReview: vi.fn(),
}));

const review = {
  id: 'r1',
  title: 'Design review: Login',
  target: 'screenshot:s1',
  status: 'proposed',
  decision: 'Apply 2 UI/UX improvements',
  rationale: '[high] Use Badge — Replace the pill\nComponent: Badge · Standard: design-standards',
  author: 'Designer',
  version: 2,
  versions: [
    {
      version: 2,
      decision: 'Apply 2 UI/UX improvements',
      rationale: '[high] Use Badge — Replace the pill',
      author: 'Designer',
      created_at: '2026-02-02T00:00:00Z',
    },
    {
      version: 1,
      decision: 'Apply 1 UI/UX improvement',
      rationale: 'v1 rationale text',
      author: 'Designer',
      created_at: '2026-01-02T00:00:00Z',
    },
  ],
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-02-02T00:00:00Z',
};

beforeEach(() => {
  vi.clearAllMocks();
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

describe('DesignWikiSection', () => {
  it('shows a loading skeleton while reviews load', () => {
    vi.mocked(listDesignReviews).mockReturnValue(new Promise(() => {}));

    render(<DesignWikiSection />);

    expect(screen.getByText('Loading')).toBeTruthy();
  });

  it('shows the empty state', async () => {
    render(<DesignWikiSection />);

    expect(
      await screen.findByText(
        'No design reviews yet. Run the Designer agent to review the screenshot library.'
      )
    ).toBeTruthy();
  });

  it('shows a list error and recovers with Retry', async () => {
    vi.mocked(listDesignReviews)
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce([review]);
    render(<DesignWikiSection />);

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Could not load design reviews.'
    );
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('Design review: Login')).toBeTruthy();
  });

  it('renders reviews and toggles version history', async () => {
    vi.mocked(listDesignReviews).mockResolvedValue([review]);
    vi.mocked(getDesignReviewHistory).mockResolvedValue(review.versions);
    render(<DesignWikiSection />);

    expect(await screen.findByText('Design review: Login')).toBeTruthy();
    expect(screen.getByText('screenshot:s1')).toBeTruthy();
    expect(screen.getByText('proposed')).toBeTruthy();
    expect(screen.getByText('v2')).toBeTruthy();
    expect(screen.getAllByText('Designer').length).toBeGreaterThan(0);
    expect(screen.getByText('Apply 2 UI/UX improvements')).toBeTruthy();
    const currentRationale = document.querySelector('pre');
    expect(currentRationale?.textContent).toContain('[high] Use Badge — Replace the pill');
    expect(currentRationale?.textContent).toContain(
      'Component: Badge · Standard: design-standards'
    );
    expect(currentRationale?.className).toContain('whitespace-pre-wrap');
    expect(currentRationale?.className).toContain('break-words');

    const toggle = screen.getByRole('button', { name: 'Show version history' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.getAttribute('aria-controls')).toBe('design-review-history-r1');
    fireEvent.click(toggle);

    await waitFor(() => expect(getDesignReviewHistory).toHaveBeenCalledWith('r1'));
    expect(
      screen.getByRole('button', { name: 'Hide version history' }).getAttribute('aria-expanded')
    ).toBe('true');
    expect(screen.getByText('v1')).toBeTruthy();
    expect(screen.getByText('v1 rationale text')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Hide version history' }));
    expect(
      screen.getByRole('button', { name: 'Show version history' }).getAttribute('aria-expanded')
    ).toBe('false');
  });

  it('shows a history error and retries', async () => {
    vi.mocked(listDesignReviews).mockResolvedValue([review]);
    vi.mocked(getDesignReviewHistory)
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(review.versions);
    render(<DesignWikiSection />);

    fireEvent.click(await screen.findByRole('button', { name: 'Show version history' }));
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Could not load design review history.'
    );
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('v1 rationale text')).toBeTruthy();
  });

  it('runs the Designer agent and refreshes reviews', async () => {
    const refreshedReview = { ...review, title: 'Refreshed design review' };
    vi.mocked(listDesignReviews).mockResolvedValueOnce([]).mockResolvedValueOnce([refreshedReview]);
    vi.mocked(runDesignerReview).mockResolvedValue({
      reviewed: 2,
      created: 1,
      updated: 1,
      skipped: 3,
      failed: 0,
      results: [],
      errors: [],
    });
    render(<DesignWikiSection />);

    fireEvent.click(await screen.findByRole('button', { name: 'Run Designer review' }));

    await waitFor(() => expect(runDesignerReview).toHaveBeenCalledWith({ limit: 5 }));
    expect(
      await screen.findByText('Reviewed 2 screenshots: 1 created, 1 updated, 3 skipped, 0 failed.')
    ).toBeTruthy();
    expect(listDesignReviews).toHaveBeenCalledTimes(2);
    expect(await screen.findByText('Refreshed design review')).toBeTruthy();
  });

  it('displays run result errors', async () => {
    vi.mocked(runDesignerReview).mockResolvedValue({
      reviewed: 1,
      created: 0,
      updated: 0,
      skipped: 0,
      failed: 1,
      results: [],
      errors: ['s1 failed'],
    });
    render(<DesignWikiSection />);

    fireEvent.click(await screen.findByRole('button', { name: 'Run Designer review' }));

    expect(await screen.findByText('s1 failed')).toBeTruthy();
  });

  it('shows the run error and re-enables the button', async () => {
    vi.mocked(runDesignerReview).mockRejectedValue(new Error('offline'));
    render(<DesignWikiSection />);

    const button = await screen.findByRole('button', { name: 'Run Designer review' });
    fireEvent.click(button);

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Could not run the Designer review.'
    );
    expect((button as HTMLButtonElement).disabled).toBe(false);
  });

  it('does not truncate long review text or add tiny label classes', async () => {
    const longReview = {
      ...review,
      target: 'screenshot:' + 'target/'.repeat(40),
      rationale: 'A very long rationale '.repeat(30),
    };
    vi.mocked(listDesignReviews).mockResolvedValue([longReview]);
    render(<DesignWikiSection />);

    await screen.findByText('Design review: Login');
    const rationale = document.querySelector('pre');
    expect(rationale?.textContent).toContain(longReview.rationale);
    expect(rationale?.className).toContain('break-words');
    expect(rationale?.className).not.toMatch(/text-\[(?:10|11)px\]/);
    expect(screen.getByText(longReview.target).textContent).toContain(longReview.target);
  });
});
