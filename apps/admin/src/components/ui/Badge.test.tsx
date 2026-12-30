import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { badgeVariants } from './Badge';
import {
  Badge,
  type BadgeInteractiveHandler,
  type BadgeInteractiveProps,
  type BadgeProps,
  type BadgeVariant,
  type Tone,
} from './index';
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

describe('Badge interactive variant', () => {
  it('keeps the default Badge decorative with no focusability or hit area', () => {
    render(<Badge>Decorative</Badge>);

    const badge = screen.getByText('Decorative');
    expect(badge.tagName).toBe('SPAN');
    expect(badge.hasAttribute('tabindex')).toBe(false);
    expect(badge.getAttribute('role')).toBeNull();
    expect(badge.getAttribute('aria-pressed')).toBeNull();
    expect(badge.className).not.toContain('badge-interactive');
    expect(badge.className).not.toContain('after:absolute');
    expect(badge.className).not.toContain('relative');
  });

  it('renders a native button with the accessible name and 44x44 ::after hit area', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Badge interactive onClick={onClick}>
        Interactive
      </Badge>
    );

    const badge = screen.getByRole('button', { name: 'Interactive' });
    expect(badge.tagName).toBe('BUTTON');
    expect(badge.getAttribute('type')).toBe('button');
    expect(badge.getAttribute('data-interactive')).toBe('true');
    expect(badge.className).toContain('badge-interactive');
    expect(badge.className).toContain('relative');
    expect(badge.className).toContain('after:absolute');
    expect(badge.className).toContain('after:h-11');
    expect(badge.className).toContain('after:w-11');
    expect(badge.className).toContain('after:-translate-x-1/2');
    expect(badge.className).toContain('after:-translate-y-1/2');
    expect(badge.className).toContain('after:pointer-events-auto');
    expect(badge.className).toContain('focus-visible:outline-2');
    expect(badge.className).toContain('focus-visible:outline-offset-2');
    expect(badge.className).toContain('focus-visible:outline-[var(--focus-ring)]');
    expect(badge.className).not.toContain('focus-visible:outline-primary');
    expect(badge.textContent).toBe('Interactive');
    // Pill geometry classes stay identical to the decorative variant.
    expect(badge.className).toContain('px-2');
    expect(badge.className).toContain('py-0.5');
    expect(badge.className).toContain('rounded-full');
    expect(badge.className).toContain('min-h-11');
    expect(badge.className).toContain('w-full');
    expect(badge.className).toContain('sm:w-auto');

    await user.click(badge);
    expect(onClick).toHaveBeenCalledTimes(1);

    badge.focus();
    expect(document.activeElement).toBe(badge);
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(3);
  });

  it('supports onSelect as an opt-in interactive trigger and disabled state', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const { rerender } = render(<Badge onSelect={onSelect}>Selectable</Badge>);

    const badge = screen.getByRole('button', { name: 'Selectable' });
    expect(badge.tagName).toBe('BUTTON');
    await user.click(badge);
    expect(onSelect).toHaveBeenCalledTimes(1);

    rerender(
      <Badge interactive disabled>
        Disabled
      </Badge>
    );
    const disabled = screen.getByRole('button', { name: 'Disabled' });
    expect(disabled.hasAttribute('disabled')).toBe(true);
  });

  it('uses no negative margins for the hit-area expansion', () => {
    render(<Badge interactive>Interactive pill</Badge>);

    const badge = screen.getByRole('button', { name: 'Interactive pill' });
    const negativeMarginClasses = [...badge.classList].filter(
      (cls) => /^-m[trblxy]?-/.test(cls) || /^m-.*-/.test(cls)
    );
    expect(negativeMarginClasses).toEqual([]);
    // The hit-area expansion uses an absolutely positioned ::after pseudo-element
    // (after:absolute + after:-translate-x-1/2 + after:-translate-y-1/2), not
    // negative margins on the badge itself.
    expect(badge.className).toContain('after:absolute');
    expect(badge.className).toContain('after:-translate-x-1/2');
    expect(badge.className).toContain('after:-translate-y-1/2');
    expect(badge.className).not.toMatch(/-m[trblxy]?-/);
  });

  it('keeps pill geometry identical to the decorative variant and does not displace siblings', () => {
    const pillGeometryClasses = [
      'inline-flex',
      'items-center',
      'rounded-full',
      'border',
      'px-2',
      'py-0.5',
      'font-medium',
      'text-xs',
    ];

    render(<Badge>Decorative</Badge>);
    const decoBadge = screen.getByText('Decorative');
    for (const cls of pillGeometryClasses) {
      expect(decoBadge.className).toContain(cls);
    }
    cleanup();

    render(<Badge interactive>Interactive</Badge>);
    const interBadge = screen.getByRole('button', { name: 'Interactive' });
    for (const cls of pillGeometryClasses) {
      expect(interBadge.className).toContain(cls);
    }

    // The interactive variant adds only the hit-area classes (badge-interactive,
    // relative, focus-visible:outline-*, after:*) plus cursor-pointer and the
    // required touch-target/mobile-stacking classes min-h-11 w-full sm:w-auto.
    // It must not add any other layout-affecting classes (width, margin,
    // padding, display) that would displace siblings or change pill geometry.
    const layoutAffectingPrefixes = [
      /^w-/,
      /^h-/,
      /^min-w-/,
      /^max-w-/,
      /^min-h-(?!0$)/,
      /^max-h-/,
      /^m[trblxy]?-/,
      /^-m[trblxy]?-/,
      /^display-/,
      /^block$/,
      /^inline$/,
      /^grid/,
      /^flex-/,
    ];
    const allowedInteractiveLayoutClasses = new Set(['min-h-11', 'w-full', 'sm:w-auto']);
    const decoExtraClasses = [...decoBadge.classList].filter((cls) =>
      layoutAffectingPrefixes.some((re) => re.test(cls))
    );
    const interExtraClasses = [...interBadge.classList].filter((cls) =>
      layoutAffectingPrefixes.some((re) => re.test(cls))
    );
    // The interactive variant must not have any layout-affecting classes that
    // the decorative variant doesn't have, apart from the required touch-target
    // and mobile-stacking classes.
    const addedLayoutClasses = interExtraClasses.filter(
      (cls) => !decoExtraClasses.includes(cls) && !allowedInteractiveLayoutClasses.has(cls)
    );
    expect(addedLayoutClasses).toEqual([]);
  });
});

describe('Badge icon and text label', () => {
  it('renders an optional decorative icon with aria-hidden alongside the visible text label', () => {
    const { container } = render(
      <Badge icon={<svg data-testid="badge-icon" viewBox="0 0 16 16" />}>In Progress</Badge>
    );

    const badge = screen.getByText('In Progress');
    expect(badge.tagName).toBe('SPAN');
    expect(badge.textContent).toBe('In Progress');

    const iconWrapper = container.querySelector('[aria-hidden="true"]');
    expect(iconWrapper).toBeTruthy();
    expect(iconWrapper?.tagName).toBe('SPAN');
    expect(iconWrapper?.querySelector('[data-testid="badge-icon"]')).toBeTruthy();
    expect(iconWrapper?.classList.contains('inline-flex')).toBe(true);
  });

  it('keeps the button accessible name as the text label when an icon is provided', () => {
    render(
      <Badge interactive icon={<svg data-testid="interactive-icon" viewBox="0 0 16 16" />}>
        Review now
      </Badge>
    );

    const button = screen.getByRole('button', { name: 'Review now' });
    expect(button.querySelector('[data-testid="interactive-icon"]')).toBeTruthy();
    expect(button.querySelector('[aria-hidden="true"]')?.tagName).toBe('SPAN');
  });

  it('requires a text label at the type level', () => {
    // @ts-expect-error Badge requires a text label so status is never conveyed by colour alone.
    const missingLabel = <Badge />;
    expect(missingLabel).toBeTruthy();
  });

  it('renders aria-label when children are absent and ariaLabel is provided', () => {
    render(<Badge ariaLabel="Status indicator" tone="success" />);

    const badge = screen.getByLabelText('Status indicator');
    expect(badge.tagName).toBe('SPAN');
    expect(badge.getAttribute('aria-label')).toBe('Status indicator');
    expect(badge.textContent).toBe('');
    expect(badge.className).toContain('text-badge-success');
  });

  it('prefers visible children text over ariaLabel when both are provided', () => {
    render(<Badge ariaLabel="Hidden label">Visible text</Badge>);

    const badge = screen.getByText('Visible text');
    expect(badge.textContent).toBe('Visible text');
    expect(badge.hasAttribute('aria-label')).toBe(false);
  });

  it('applies aria-label to interactive button when children are absent', () => {
    const onClick = vi.fn();
    render(<Badge interactive ariaLabel="Close filter" onClick={onClick} />);

    const button = screen.getByRole('button', { name: 'Close filter' });
    expect(button.tagName).toBe('BUTTON');
    expect(button.getAttribute('aria-label')).toBe('Close filter');
    expect(button.textContent).toBe('');
  });
});

describe('Badge interactive prop types exported from ui barrel (COM-1316)', () => {
  it('exposes BadgeInteractiveProps and BadgeInteractiveHandler alongside BadgeProps/BadgeVariant/Tone', () => {
    const onSelect: BadgeInteractiveHandler = vi.fn();
    const interactiveProps: BadgeInteractiveProps = {
      interactive: true,
      onSelect,
      disabled: false,
    };
    const variant: BadgeVariant = 'destructive';
    const tone: Tone = 'danger';
    const props: BadgeProps = {
      children: 'Interactive',
      variant,
      tone,
      ...interactiveProps,
    };

    expect(props.interactive).toBe(true);
    expect(props.onSelect).toBe(onSelect);
    expect(props.children).toBe('Interactive');
  });
});

describe('Badge AA-contrast tone token class pairs (COM-1320)', () => {
  it('applies an explicit text-* and bg-* token pair for each tone with inline-flex and shrink-0', () => {
    const tones = [
      ['neutral', 'text-badge-neutral', 'bg-badge-neutral-background'],
      ['info', 'text-badge-info', 'bg-badge-info-background'],
      ['success', 'text-badge-success', 'bg-badge-success-background'],
      ['warning', 'text-badge-warning', 'bg-badge-warning-background'],
      ['danger', 'text-badge-danger', 'bg-badge-danger-background'],
    ] as const;

    render(
      <>
        {tones.map(([tone]) => (
          <Badge key={tone} tone={tone}>
            {tone}
          </Badge>
        ))}
      </>
    );

    for (const [tone, textClass, bgClass] of tones) {
      const badge = screen.getByText(tone);
      expect(badge.className).toContain(textClass);
      expect(badge.className).toContain(bgClass);
      expect(badge.className).toContain('inline-flex');
      expect(badge.className).toContain('shrink-0');
    }
  });

  it('carries status meaning in visible text and marks icons aria-hidden', () => {
    render(
      <Badge tone="danger" icon={<span>!</span>}>
        Failed
      </Badge>
    );

    expect(screen.getByText('Failed')).toBeTruthy();
    const icon = screen.getByText('!');
    expect(icon.parentElement?.getAttribute('aria-hidden')).toBe('true');
  });
});
