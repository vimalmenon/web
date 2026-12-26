import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CodeCoveragePanel, { nextHourlyRun } from './CodeCoveragePanel';
import type { CodeCoverage } from '../lib/helios';

afterEach(cleanup);

const coverage: CodeCoverage = {
  pct_analysed: 82.5,
  total_units: 1000,
  analysed: 825,
  stale: 12,
  unknown: 3,
  last_sweep_at: '2026-01-01T10:00:00Z',
};

describe('CodeCoveragePanel', () => {
  it('shows error state with retry', async () => {
    const onRetry = vi.fn();
    const user = userEvent.setup();
    render(<CodeCoveragePanel coverage={null} error onRetry={onRetry} />);
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('shows loading skeleton when loading and no coverage', () => {
    render(<CodeCoveragePanel coverage={null} loading />);
    expect(screen.getByLabelText(/loading code coverage/i)).toBeTruthy();
  });

  it('shows empty note when coverage is null', () => {
    render(<CodeCoveragePanel coverage={null} />);
    expect(screen.getByText('No sweep has run yet.')).toBeTruthy();
  });

  it('renders coverage summary and progress bar', () => {
    render(<CodeCoveragePanel coverage={coverage} />);
    expect(screen.getByText('Code coverage')).toBeTruthy();
    expect(screen.getByRole('progressbar')).toBeTruthy();
    expect(screen.getByText(/82.5% of 1000 units analysed/)).toBeTruthy();
  });

  it('uses sweepRuns next_run_at when available', () => {
    render(
      <CodeCoveragePanel
        coverage={coverage}
        sweepRuns={[{ next_run_at: '2026-02-01T00:00:00Z' } as never]}
      />
    );
    expect(screen.getByText('Next run:')).toBeTruthy();
  });

  it('shows never when no last sweep', () => {
    render(<CodeCoveragePanel coverage={{ ...coverage, last_sweep_at: null }} />);
    expect(screen.getByText('never')).toBeTruthy();
  });

  it('clamps percentage', () => {
    render(<CodeCoveragePanel coverage={{ ...coverage, pct_analysed: 150 }} />);
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('100');
  });

  it('nextHourlyRun returns next hour ISO', () => {
    const now = new Date('2026-01-01T10:23:45Z');
    expect(nextHourlyRun(now)).toBe('2026-01-01T11:00:00.000Z');
  });
});
