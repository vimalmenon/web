import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LiveRegion } from './LiveRegion';

afterEach(cleanup);

describe('LiveRegion', () => {
  it('defaults to a polite status region with atomic announcements', () => {
    render(<LiveRegion message="Loading stories..." />);

    const region = screen.getByRole('status');
    expect(region).toHaveTextContent('Loading stories...');
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(region).toHaveAttribute('aria-atomic', 'true');
    expect(region).toHaveClass('sr-only');
  });

  it('uses assertive alert semantics for critical announcements', () => {
    render(<LiveRegion message="Could not load stories." politeness="assertive" />);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Could not load stories.');
    expect(alert).toHaveAttribute('aria-live', 'assertive');
    expect(alert).toHaveAttribute('aria-atomic', 'true');
  });

  it('supports custom role, non-atomic updates, and test ids', () => {
    render(
      <LiveRegion
        message="5 stories found"
        politeness="polite"
        atomic={false}
        role="log"
        className="extra"
        data-testid="results-live"
      />
    );

    const region = screen.getByRole('log');
    expect(region).toHaveTextContent('5 stories found');
    expect(region).toHaveAttribute('aria-atomic', 'false');
    expect(region).toHaveAttribute('data-testid', 'results-live');
    expect(region).toHaveClass('sr-only', 'extra');
  });
});
