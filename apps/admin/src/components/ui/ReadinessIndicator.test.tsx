import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { ReadinessIndicator } from './ReadinessIndicator';

describe('ReadinessIndicator', () => {
  afterEach(cleanup);

  it('shows Ready without a readiness check link', () => {
    render(<ReadinessIndicator state="ready" />);

    expect(screen.getByText('Ready')).toBeTruthy();
    expect(screen.queryByText('View readiness check')).toBeNull();
  });

  it('shows the unmet prerequisite, reason, and readiness check link', () => {
    render(<ReadinessIndicator state="unmet" reason="Missing: Acceptance criteria" />);

    expect(screen.getByText('Prerequisite unmet')).toBeTruthy();
    expect(screen.getByText('Missing: Acceptance criteria')).toBeTruthy();
    expect(screen.getByText('View readiness check').getAttribute('href')).toBe(
      '/product-owner/readiness'
    );
  });

  it('keeps the readiness check link when no reason is provided', () => {
    render(<ReadinessIndicator state="unmet" />);

    expect(screen.getByText('View readiness check')).toBeTruthy();
    expect(screen.queryByText('Missing: Acceptance criteria')).toBeNull();
    expect(screen.getByRole('status').querySelector('p')).toBeNull();
  });

  it('shows Unconfirmed without a readiness check link', () => {
    render(<ReadinessIndicator state="unconfirmed" />);

    expect(screen.getByText('Unconfirmed')).toBeTruthy();
    expect(screen.queryByText('View readiness check')).toBeNull();
  });

  it('announces unmet readiness as a status rather than an alert', () => {
    render(<ReadinessIndicator state="unmet" />);

    expect(screen.getByRole('status')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
