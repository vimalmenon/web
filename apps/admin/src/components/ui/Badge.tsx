import { cva, type VariantProps } from 'class-variance-authority';
import type * as React from 'react';
import { cn } from '../../lib/utils';

/** Small shared pieces so seven pages do not each invent their own chip and card. */

const toneClasses = {
  neutral: 'border-border text-badge-neutral',
  primary: 'border-primary bg-primary/5 text-primary',
  info: 'border-info bg-accent/5 text-badge-info',
  success: 'border-success bg-success/5 text-badge-success',
  warning: 'border-warning bg-warning/5 text-badge-warning',
  danger: 'border-danger bg-danger/5 text-badge-danger',
} as const;

export type Tone = keyof typeof toneClasses;

/**
 * shadcn/ui Badge variants (cva) using this repo's tone tokens.
 *
 * `tone` is the legacy admin API; `variant` maps the shadcn/ui Badge names
 * (`default`, `secondary`, `destructive`, `outline`) onto the same tones so
 * callers migrating from shadcn docs can use either prop.
 */
export const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2 py-0.5 font-medium',
  {
    variants: {
      tone: toneClasses,
      size: { sm: 'text-xs', md: 'text-sm' },
      wrap: { true: 'max-w-full wrap-anywhere', false: 'shrink-0' },
    },
    defaultVariants: {
      tone: 'neutral',
      size: 'sm',
      wrap: false,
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

export type BadgeProps = React.ComponentProps<'span'> &
  VariantProps<typeof badgeVariants> & {
    variant?: BadgeVariant;
  };

/**
 * Admin Badge built on the shadcn/ui Badge pattern: cva variants, `cn` class
 * merging, `data-slot="badge"` and native span props. Keeps the legacy admin
 * props API (`tone`, `size`, `wrap`, `className`, `children`) intact.
 */
export function Badge({ children, tone, size, wrap, variant, className, ...props }: BadgeProps) {
  const resolvedTone = tone ?? (variant ? shadcnVariantTones[variant] : undefined);

  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ tone: resolvedTone, size, wrap }), className)}
      {...props}
    >
      {children}
    </span>
  );
}
