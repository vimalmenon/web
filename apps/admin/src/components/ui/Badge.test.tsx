import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { badgeVariants } from './Badge';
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

    expect(screen.getByText('In Progress').className.includes('text-badge-info')).toBe(true);
    expect(screen.getByText('Completed').className.includes('text-badge-success')).toBe(true);
    expect(screen.getByText('Primary').className.includes('text-primary')).toBe(true);
    expect(screen.getByText('Warning').className.includes('text-badge-warning')).toBe(true);
    expect(screen.getByText('Danger').className.includes('text-badge-danger')).toBe(true);
    expect(screen.getByText('Neutral').className.includes('text-badge-neutral')).toBe(true);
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
    expect(badge.className).not.toContain('shrink-0');
  });

  it('renders the shadcn/ui badge primitive marker and base classes', () => {
    render(<Badge>Grooming</Badge>);
    const badge = screen.getByText('Grooming');
    expect(badge.getAttribute('data-slot')).toBe('badge');
    expect([...badge.classList]).toEqual(
      expect.arrayContaining([
        'inline-flex',
        'items-center',
        'rounded-full',
        'border',
        'px-2',
        'py-0.5',
        'font-medium',
        'text-xs',
        'shrink-0',
      ])
    );
  });

  it('supports shadcn/ui variant aliases alongside legacy tone', () => {
    render(
      <>
        <Badge variant="default">Default variant</Badge>
        <Badge variant="secondary">Secondary variant</Badge>
        <Badge variant="destructive">Destructive variant</Badge>
        <Badge variant="outline">Outline variant</Badge>
        <Badge tone="success" variant="destructive">
          Tone wins
        </Badge>
      </>
    );

    expect(screen.getByText('Default variant').className).toContain('text-primary');
    expect(screen.getByText('Secondary variant').className).toContain('text-badge-neutral');
    expect(screen.getByText('Destructive variant').className).toContain('text-badge-danger');
    expect(screen.getByText('Outline variant').className).toContain('text-badge-neutral');
    expect(screen.getByText('Tone wins').className).toContain('text-badge-success');
  });

  it('forwards native span props and exposes badgeVariants for class composition', () => {
    render(
      <Badge role="status" aria-label="Story state" title="In Progress" data-testid="badge">
        In Progress
      </Badge>
    );
    const badge = screen.getByTestId('badge');
    expect(badge.getAttribute('role')).toBe('status');
    expect(badge.getAttribute('aria-label')).toBe('Story state');
    expect(badge.getAttribute('title')).toBe('In Progress');
    expect(badgeVariants({ tone: 'danger' })).toContain('border-danger');
  });
});
