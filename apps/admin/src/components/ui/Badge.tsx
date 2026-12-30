import { cva, type VariantProps } from 'class-variance-authority';
import type * as React from 'react';
import { cn } from '../../lib/utils';

/** Small shared pieces so seven pages do not each invent their own chip and card. */

const toneClasses = {
  neutral: 'border-border text-badge-neutral bg-badge-neutral-background',
  primary: 'border-primary text-primary bg-primary/5',
  info: 'border-info text-badge-info bg-badge-info-background',
  success: 'border-success text-badge-success bg-badge-success-background',
  warning: 'border-warning text-badge-warning bg-badge-warning-background',
  danger: 'border-danger text-badge-danger bg-badge-danger-background',
} as const;

export type Tone = keyof typeof toneClasses;

/**
 * shadcn/ui Badge variants (cva) using this repo's tone tokens.
 *
 * `tone` is the legacy admin API; `variant` maps the shadcn/ui Badge names
 * (`default`, `secondary`, `destructive`, `outline`) onto the same tones so
 * callers migrating from shadcn docs can use either prop.
 *
 * `interactive` renders a native button with the expanded 44x44px hit area
 * supplied by an absolutely positioned ::after pseudo-element. The pseudo
 * element does not participate in layout, so pill padding, height, width, and
 * sibling flow stay identical to the decorative span.
 */
export const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2 py-0.5 font-medium',
  {
    variants: {
      tone: toneClasses,
      size: { sm: 'text-xs', md: 'text-sm' },
      wrap: { true: 'max-w-full wrap-anywhere', false: 'shrink-0' },
      interactive: {
        true: "badge-interactive relative cursor-pointer min-h-11 w-full sm:w-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] after:pointer-events-auto after:absolute after:left-1/2 after:top-1/2 after:h-11 after:w-11 after:min-h-11 after:min-w-11 after:-translate-x-1/2 after:-translate-y-1/2 after:content-['']",
        false: '',
      },
    },
    defaultVariants: {
      tone: 'neutral',
      size: 'sm',
      wrap: false,
      interactive: false,
    },
  }
);

const shadcnVariantTones = {
  default: 'primary',
  secondary: 'neutral',
  destructive: 'danger',
  outline: 'neutral',
} as const satisfies Record<string, Tone>;

export type BadgeVariant = keyof typeof shadcnVariantTones;

export type BadgeProps = Omit<React.ComponentProps<'span'>, 'onSelect' | 'children'> &
  VariantProps<typeof badgeVariants> & {
    variant?: BadgeVariant;
    /** Visible text label; status must never be conveyed by colour alone. */
    children?: React.ReactNode;
    /** Accessible label when children are absent; status must never be conveyed by colour alone. */
    ariaLabel?: string;
    /** Optional decorative icon rendered alongside the text label with aria-hidden. */
    icon?: React.ReactNode;
    /** Convenience click handler for the interactive variant. */
    onSelect?: () => void;
    disabled?: boolean;
  };

/** Click/select handler type accepted by the interactive Badge path. */
export type BadgeInteractiveHandler = () => void;

/** Prop subset that opts a Badge into the interactive button rendering path. */
export type BadgeInteractiveProps = Pick<
  BadgeProps,
  'interactive' | 'onSelect' | 'onClick' | 'disabled'
>;

/**
 * Admin Badge built on the shadcn/ui Badge pattern: cva variants, `cn` class
 * merging, `data-slot="badge"` and native span props. Keeps the legacy admin
 * props API (`tone`, `size`, `wrap`, `className`, `children`) intact.
 *
 * Default badges are decorative, non-focusable spans. Passing `interactive`
 * (or an `onClick`/`onSelect` handler) opts into the native button variant.
 */
export function Badge({
  children,
  ariaLabel,
  icon,
  tone,
  size,
  wrap,
  variant,
  className,
  interactive,
  onSelect,
  onClick,
  disabled,
  ...props
}: BadgeProps) {
  const resolvedTone = tone ?? (variant ? shadcnVariantTones[variant] : undefined);
  const isInteractive = interactive ?? Boolean(onSelect || onClick);
  const classes = cn(
    badgeVariants({ tone: resolvedTone, size, wrap, interactive: isInteractive }),
    className
  );
  const iconDecoration = icon ? (
    <span aria-hidden="true" className="inline-flex shrink-0 items-center">
      {icon}
    </span>
  ) : null;
  const accessibleLabel = children ? undefined : ariaLabel;

  if (isInteractive) {
    return (
      <button
        type="button"
        data-slot="badge"
        data-interactive="true"
        className={classes}
        disabled={disabled}
        aria-label={accessibleLabel}
        onClick={onClick ?? (onSelect ? () => onSelect() : undefined)}
        {...(props as React.ComponentProps<'button'>)}
      >
        {iconDecoration}
        {children}
      </button>
    );
  }

  return (
    <span data-slot="badge" className={classes} aria-label={accessibleLabel} {...props}>
      {iconDecoration}
      {children}
    </span>
  );
}
