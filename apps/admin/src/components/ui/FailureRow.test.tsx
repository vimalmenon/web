import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getCaptureStatus, getUxSuggestions, type CaptureSourceStatus } from '../../lib/helios';
import CaptureStatusPanel from '../CaptureStatusPanel';
import { FailureRow } from './FailureRow';

vi.mock('../../lib/helios', () => ({
  getCaptureStatus: vi.fn(),
  getUxSuggestions: vi.fn(),
  createStoryFromUxSuggestion: vi.fn(),
}));

const sources: CaptureSourceStatus[] = [
  {
    source: 'Accessibility review',
    last_run: '2026-12-12T08:00:00Z',
    last_success: '2026-12-12T08:00:00Z',
    items_captured: 12,
    failures: 0,
    status: 'ok',
  },
  {
    source: 'Workflow feedback',
    last_run: 'unrecognized timestamp',
    last_success: null,
    items_captured: 0,
    failures: 2,
    status: 'failed',
  },
];

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getCaptureStatus).mockResolvedValue(sources);
  vi.mocked(getUxSuggestions).mockResolvedValue([]);
});

afterEach(cleanup);

describe('FailureRow', () => {
  it('renders an error note with retry when error is provided', () => {
    const onRetry = vi.fn();
    render(<FailureRow error="Could not load failures." onRetry={onRetry} />);

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('Could not load failures.')).toBeTruthy();
    const retryButton = screen.getByRole('button', { name: /retry/i });
    expect(retryButton.className).toContain('min-h-11');
    expect(retryButton.className).toContain('w-full');
    expect(retryButton.className).toContain('sm:w-auto');
    fireEvent.click(retryButton);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders an empty note when there are no failures', () => {
    render(<FailureRow failures={[]} emptyMessage="All clear." />);

    expect(screen.getByRole('status')).toBeTruthy();
    expect(screen.getByText('All clear.')).toBeTruthy();
  });

  it('renders populated failures with severity text, message, metadata and retry', () => {
    const onRetry = vi.fn();
    render(
      <FailureRow
        onRetry={onRetry}
        failures={[
          {
            id: 'f1',
            title: 'Capture failed',
            message: 'Upstream timeout while capturing source.',
            severity: 'error',
            source: 'capture',
            timestamp: '2026-12-30 03:00',
            followUpStoryId: 'COM-123',
          },
          {
            title: 'Slow source',
            severity: 'warning',
          },
          {
            title: 'Notice',
            severity: 'info',
            action: <span>Details</span>,
          },
        ]}
      />
    );

    expect(screen.getByText('Capture failed')).toBeTruthy();
    expect(screen.getByText('Upstream timeout while capturing source.')).toBeTruthy();
    expect(screen.getByText('capture')).toBeTruthy();
    expect(screen.getByText('2026-12-30 03:00')).toBeTruthy();
    expect(screen.getByText('Error')).toBeTruthy();
    expect(screen.getByText('Warning')).toBeTruthy();
    expect(screen.getByText('Info')).toBeTruthy();
    // Severity is conveyed by text and a decorative aria-hidden icon, not colour alone.
    for (const label of ['Error', 'Warning', 'Info']) {
      const badge = screen.getByText(label).closest('[data-slot="badge"]');
      expect(badge).toBeTruthy();
      expect(badge?.querySelector('[aria-hidden="true"]')).toBeTruthy();
    }
    expect(screen.getByText('Details')).toBeTruthy();

    const retryButtons = screen.getAllByRole('button', { name: /retry/i });
    expect(retryButtons.length).toBeGreaterThan(0);
    expect(retryButtons[0].className).toContain('min-h-11');
    expect(retryButtons[0].className).toContain('w-full');
    expect(retryButtons[0].className).toContain('sm:w-auto');

    fireEvent.click(retryButtons[0]);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('omits the retry control when no handler is provided', () => {
    render(<FailureRow failures={[{ id: 'f1', title: 'Capture failed', severity: 'error' }]} />);

    expect(screen.getByText('Capture failed')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /retry/i })).toBeNull();
  });

  it('renders custom badge labels and details for populated rows', () => {
    render(
      <FailureRow
        failures={[
          {
            id: 'custom',
            title: 'Custom failure',
            badgeLabel: 'Failed · 3 items',
            badgeTone: 'danger',
            details: [
              { label: 'Failures', value: 3, tone: 'danger' },
              { label: 'Owner', value: 'oracle' },
            ],
          },
        ]}
      />
    );

    const row = within(screen.getAllByTestId('failure-row')[0]);
    expect(row.getByText('Failed · 3 items')).toBeTruthy();
    expect(row.getByText('Failures')).toBeTruthy();
    expect(row.getByText('3').className).toContain('text-danger');
    expect(row.getByText('Owner')).toBeTruthy();
    expect(row.getByText('oracle')).toBeTruthy();
  });
});

describe('CaptureStatusPanel FailureRow integration', () => {
  it('renders capture sources through FailureRow', async () => {
    render(<CaptureStatusPanel />);

    const rows = await screen.findAllByTestId('failure-row');
    expect(rows).toHaveLength(2);
    const okRow = within(rows[0]);
    expect(okRow.getByRole('heading', { name: 'Accessibility review' })).toBeTruthy();
    expect(okRow.getByText('OK · 12 items')).toBeTruthy();

    const failedRow = within(rows[1]);
    expect(failedRow.getByRole('heading', { name: 'Workflow feedback' })).toBeTruthy();
    expect(failedRow.getByText('Failed · 0 items')).toBeTruthy();
    expect(failedRow.getByText('Failures')).toBeTruthy();
    expect(failedRow.getByText('2')).toBeTruthy();
  });
});
