import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Badge } from './index';
import { Badge as uiBadge } from './index';
import { Badge as StubBadge } from './Badge';

afterEach(cleanup);

describe('Badge semantic element and barrel export', () => {
  it('renders a span carrying its label text and is exported from the ui barrel', () => {
    render(<Badge>Grooming</Badge>);

    const badge = screen.getByText('Grooming');
    expect(badge.tagName).toBe('SPAN');
    expect(badge.textContent).toBe('Grooming');
    expect(Badge).toBe(uiBadge);
  });

  it('re-exports the barrel Badge from the stub', () => {
    expect(StubBadge).toBe(Badge);
  });
});

describe('Badge tone text colors', () => {
  it('applies AA-compliant text color classes for each tone', () => {
    render(
      <>
        <Badge tone="info">In Progress</Badge>
        <Badge tone="success">Completed</Badge>
        <Badge tone="primary">Primary</Badge>
        <Badge tone="warning">Warning</Badge>
        <Badge tone="danger">Danger</Badge>
        <Badge tone="neutral">Neutral</Badge>
      </>
    );

    expect(screen.getByText('In Progress').className.includes('text-info')).toBe(true);
    expect(screen.getByText('Completed').className.includes('text-success-dark')).toBe(true);
    expect(screen.getByText('Primary').className.includes('text-primary')).toBe(true);
    expect(screen.getByText('Warning').className.includes('text-warning')).toBe(true);
    expect(screen.getByText('Danger').className.includes('text-danger')).toBe(true);
    expect(screen.getByText('Neutral').className.includes('text-muted')).toBe(true);
  });

  it('applies the md text size and wrap classes when requested', () => {
    render(
      <Badge tone="neutral" size="md" wrap>
        Wrapped badge
      </Badge>
    );

    const badge = screen.getByText('Wrapped badge');
    expect(badge.className).toContain('text-sm');
    expect(badge.className).toContain('max-w-full');
    expect(badge.className).toContain('wrap-anywhere');
  });
});
