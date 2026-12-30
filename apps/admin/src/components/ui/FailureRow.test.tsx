import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FailureRow } from './FailureRow';

afterEach(cleanup);

describe('FailureRow', () => {
  it('renders an error note with retry when error is provided', () => {
    const onRetry = vi.fn();
    render(<FailureRow error="Could not load failures." onRetry={onRetry} />);

    expect(screen.getByText('Could not load failures.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders an empty note when there are no failures', () => {
    render(<FailureRow failures={[]} emptyMessage="All clear." />);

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
    expect(screen.getByText('Details')).toBeTruthy();

    fireEvent.click(screen.getAllByRole('button', { name: /retry/i })[0]);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
