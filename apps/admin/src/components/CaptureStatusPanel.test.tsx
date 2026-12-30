import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createStoryFromUxSuggestion,
  getCaptureStatus,
  getUxSuggestions,
  type CaptureSourceStatus,
  type UxSuggestion,
  type UxSuggestionCreateResult,
} from '../lib/helios';
import CaptureStatusPanel from './CaptureStatusPanel';

vi.mock('../lib/helios', () => ({
  getCaptureStatus: vi.fn(),
  getUxSuggestions: vi.fn(),
  createStoryFromUxSuggestion: vi.fn(),
}));

const timestamp = '2026-12-12T08:00:00Z';
const okSource: CaptureSourceStatus = {
  source: 'Accessibility review',
  last_run: timestamp,
  last_success: timestamp,
  items_captured: 12,
  failures: 0,
  status: 'ok',
};
const sources: CaptureSourceStatus[] = [
  okSource,
  {
    source: 'Workflow feedback',
    last_run: 'unrecognized timestamp',
    last_success: null,
    items_captured: 0,
    failures: 2,
    status: 'failed',
  },
  { ...okSource, source: 'Incident follow-up', items_captured: 1, status: 'warning' },
  { ...okSource, source: 'New source', items_captured: 0, status: 'unknown' },
];

const suggestion: UxSuggestion = {
  id: 's1',
  title: 'Fix contrast',
  description: 'Improve focus indicator contrast.',
  priority: 1,
  source: 'Accessibility review',
  created_at: timestamp,
  status: 'pending',
};
const suggestions: UxSuggestion[] = [
  suggestion,
  { ...suggestion, id: 's2', title: 'Clarify recovery steps', priority: 2, description: '' },
];
const createdStory = { identifier: 'COM-900', url: null, suggestion_id: 's1' };
const captureRegion = () => within(screen.getByRole('region', { name: 'Capture status' }));
const suggestionsRegion = () =>
  within(screen.getByRole('region', { name: 'Pending UX suggestions' }));
const createButtonName = 'Create story from suggestion: Fix contrast';

function deferCreate() {
  let resolve!: (value: UxSuggestionCreateResult) => void;
  const pending = new Promise<UxSuggestionCreateResult>((done) => {
    resolve = done;
  });
  vi.mocked(createStoryFromUxSuggestion).mockReturnValueOnce(pending);
  return () => resolve(createdStory);
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getCaptureStatus).mockResolvedValue(sources);
  vi.mocked(getUxSuggestions).mockResolvedValue(suggestions);
});

afterEach(cleanup);

describe('CaptureStatusPanel', () => {
  it('shows loading in both sections while requests are pending', () => {
    vi.mocked(getCaptureStatus).mockReturnValue(new Promise(() => {}));
    vi.mocked(getUxSuggestions).mockReturnValue(new Promise(() => {}));

    render(<CaptureStatusPanel />);

    expect(captureRegion().getByText('Loading')).toBeTruthy();
    expect(suggestionsRegion().getByText('Loading')).toBeTruthy();
  });

  it('shows empty states and zero counts', async () => {
    vi.mocked(getCaptureStatus).mockResolvedValue([]);
    vi.mocked(getUxSuggestions).mockResolvedValue([]);

    render(<CaptureStatusPanel />);

    expect(await captureRegion().findByText('No capture sources configured.')).toBeTruthy();
    expect(await suggestionsRegion().findByText('No pending suggestions.')).toBeTruthy();
    expect(captureRegion().getByText('0 sources')).toBeTruthy();
    expect(suggestionsRegion().getByText('0 suggestions')).toBeTruthy();
  });

  it('shows capture statuses, timestamps and counts as text in a live region', async () => {
    render(<CaptureStatusPanel />);

    const region = captureRegion();
    const ok = await region.findByRole('heading', { name: 'Accessibility review' });
    const failed = region.getByRole('heading', { name: 'Workflow feedback' });
    expect(ok.closest('[aria-live="polite"]')).not.toBeNull();
    const okRow = within(ok.closest('li')!);
    expect(okRow.getByText('OK · 12 items')).toBeTruthy();
    expect(okRow.getByText('Last run')).toBeTruthy();
    expect(okRow.getByText('Last success')).toBeTruthy();
    expect(okRow.getAllByText(new Date(timestamp).toLocaleString())).toHaveLength(2);
    expect(okRow.getByText('Items captured')).toBeTruthy();
    expect(okRow.getByText('12')).toBeTruthy();
    const failedRow = within(failed.closest('li')!);
    expect(failedRow.getByText('Failed · 0 items')).toBeTruthy();
    expect(failedRow.getByText('unrecognized timestamp')).toBeTruthy();
    expect(failedRow.getByText('Never')).toBeTruthy();
    expect(failedRow.getByText('Failures')).toBeTruthy();
    expect(failedRow.getByText('2')).toBeTruthy();
    expect(region.getByText('Attention · 1 item')).toBeTruthy();
    expect(region.getByText('Not run · 0 items')).toBeTruthy();
  });

  it('caps the displayed suggestions at five and labels their priorities', async () => {
    vi.mocked(getUxSuggestions).mockResolvedValue([
      ...suggestions,
      ...[3, 4, 5, 6].map((n) => ({
        ...suggestion,
        id: `s${n}`,
        title: `Suggestion ${n}`,
        priority: n,
      })),
    ]);

    render(<CaptureStatusPanel />);

    const region = suggestionsRegion();
    expect(await region.findAllByRole('listitem')).toHaveLength(5);
    expect(region.getByText('5 suggestions')).toBeTruthy();
    expect(region.getByText('Urgent')).toBeTruthy();
    expect(region.getByText('High')).toBeTruthy();
    expect(region.getByText('Medium')).toBeTruthy();
    expect(region.getAllByText('Low')).toHaveLength(2);
    expect(region.queryByRole('heading', { name: 'Suggestion 6' })).toBeNull();
  });

  it('retries capture status without refetching suggestions', async () => {
    vi.mocked(getCaptureStatus).mockRejectedValueOnce(new Error('offline'));

    render(<CaptureStatusPanel />);

    const region = captureRegion();
    expect((await region.findByRole('alert')).textContent).toContain(
      'Could not load capture status.'
    );
    expect(await suggestionsRegion().findByRole('heading', { name: 'Fix contrast' })).toBeTruthy();
    fireEvent.click(region.getByRole('button', { name: 'Retry' }));

    expect(await region.findByRole('heading', { name: 'Accessibility review' })).toBeTruthy();
    expect(getUxSuggestions).toHaveBeenCalledTimes(1);
  });

  it('retries suggestions without refetching capture status', async () => {
    vi.mocked(getUxSuggestions).mockRejectedValueOnce(new Error('offline'));

    render(<CaptureStatusPanel />);

    const region = suggestionsRegion();
    expect((await region.findByRole('alert')).textContent).toContain(
      'Could not load UX suggestions.'
    );
    expect(
      await captureRegion().findByRole('heading', { name: 'Accessibility review' })
    ).toBeTruthy();
    fireEvent.click(region.getByRole('button', { name: 'Retry' }));

    expect(await region.findByRole('heading', { name: 'Fix contrast' })).toBeTruthy();
    expect(getCaptureStatus).toHaveBeenCalledTimes(1);
  });

  it('shows a busy create button and announces success after consuming the last suggestion', async () => {
    vi.mocked(getUxSuggestions).mockResolvedValue([suggestion]);
    const finish = deferCreate();
    render(<CaptureStatusPanel />);

    const region = suggestionsRegion();
    const button = await region.findByRole<HTMLButtonElement>('button', { name: createButtonName });
    fireEvent.click(button);
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(button.textContent).toBe('Creating…');
    finish();

    expect(await region.findByText('Created story COM-900.')).toBeTruthy();
    expect(region.queryByRole('heading', { name: 'Fix contrast' })).toBeNull();
    expect(region.getByText('No pending suggestions.')).toBeTruthy();
    expect(createStoryFromUxSuggestion).toHaveBeenCalledExactlyOnceWith('s1');
  });

  it('keeps a failed suggestion available for retry and only removes it on success', async () => {
    vi.mocked(createStoryFromUxSuggestion)
      .mockRejectedValueOnce(new Error('backend down'))
      .mockResolvedValueOnce(createdStory);
    render(<CaptureStatusPanel />);

    const region = suggestionsRegion();
    const button = await region.findByRole<HTMLButtonElement>('button', { name: createButtonName });
    fireEvent.click(button);
    expect((await region.findByRole('alert')).textContent).toContain(
      'Could not create story: backend down'
    );
    expect(region.getByRole('heading', { name: 'Fix contrast' })).toBeTruthy();
    expect(button.disabled).toBe(false);
    expect(button.textContent).toBe('Create story');
    fireEvent.click(button);

    expect(await region.findByText('Created story COM-900.')).toBeTruthy();
    expect(region.queryByRole('heading', { name: 'Fix contrast' })).toBeNull();
    expect(region.getByRole('heading', { name: 'Clarify recovery steps' })).toBeTruthy();
  });

  it('guards against double submits and concurrent creates', async () => {
    const finish = deferCreate();
    render(<CaptureStatusPanel />);

    const region = suggestionsRegion();
    const button = await region.findByRole('button', { name: createButtonName });
    const otherButton = region.getByRole<HTMLButtonElement>('button', {
      name: 'Create story from suggestion: Clarify recovery steps',
    });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(otherButton.disabled).toBe(false);
    fireEvent.click(otherButton);
    expect(createStoryFromUxSuggestion).toHaveBeenCalledExactlyOnceWith('s1');
    finish();

    expect(await region.findByText('Created story COM-900.')).toBeTruthy();
    expect(otherButton.disabled).toBe(false);
  });

  it('renders one FailureRow per capture source failure', async () => {
    render(<CaptureStatusPanel />);

    const rows = await screen.findAllByTestId('failure-row');
    expect(rows).toHaveLength(sources.length);
    expect(rows.map((row) => within(row).getByRole('heading').textContent)).toEqual(
      sources.map((source) => source.source)
    );
    for (const row of rows) {
      expect(row.tagName).toBe('LI');
    }
  });

  it('renders the shared EmptyNote in the empty capture state', async () => {
    vi.mocked(getCaptureStatus).mockResolvedValue([]);
    vi.mocked(getUxSuggestions).mockResolvedValue([]);
    render(<CaptureStatusPanel />);

    const emptyText = await captureRegion().findByText('No capture sources configured.');
    const emptyNote = emptyText.closest('[role="status"]');
    expect(emptyNote).not.toBeNull();
    expect(emptyNote?.textContent).toBe('No capture sources configured.');
    expect(emptyText.tagName).toBe('P');
    expect(emptyText.className).toContain('border-dashed');
  });

  it('renders the shared ErrorNote in the capture error state', async () => {
    vi.mocked(getCaptureStatus).mockRejectedValueOnce(new Error('offline'));
    render(<CaptureStatusPanel />);

    const alert = await captureRegion().findByRole('alert');
    expect(alert.textContent).toContain('Could not load capture status.');
    expect(alert.getAttribute('aria-live')).toBe('assertive');
    expect(alert.className).toContain('border-danger');
    expect(alert.querySelector('svg[aria-hidden]')).not.toBeNull();
  });
});
