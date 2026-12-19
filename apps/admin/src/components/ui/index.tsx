import { X } from 'lucide-react';

export { Avatar } from './Avatar';
export type { AvatarProps } from './Avatar';
export { default as Breadcrumb } from './Breadcrumb';
export { default as DataTable } from './DataTable';
export type { Column } from './DataTable';
export { KpiStrip } from './KpiStrip';
export type { KpiItem } from './KpiStrip';
export { PONav } from './PONav';
export { ReadinessIndicator } from './ReadinessIndicator';
export { RelatedLinks } from './RelatedLinks';
export type { RelatedLink } from './RelatedLinks';
export { StoriesNav } from './StoriesNav';
export { StoryRow } from './StoryRow';
export { StorySpecs } from './StorySpecs';
export type { StorySpecValues } from './StorySpecs';
export { TabLinks, Tabs } from './Tabs';
export type { TabLinkOption, TabOption } from './Tabs';
export { Textarea } from './Textarea';

/** Small shared pieces so seven pages do not each invent their own chip and card. */

const toneClasses = {
  neutral: 'border-border text-muted',
  primary: 'border-primary/40 bg-primary/5 text-primary',
  info: 'border-accent/40 bg-accent/5 text-info',
  success: 'border-success/40 bg-success/5 text-success-dark',
  warning: 'border-warning/40 bg-warning/5 text-warning',
  danger: 'border-danger/40 bg-danger/5 text-danger',
} as const;

export type Tone = keyof typeof toneClasses;

export function Badge({
  children,
  tone = 'neutral',
  size = 'sm',
  wrap = false,
  className = '',
}: {
  children: React.ReactNode;
  tone?: Tone;
  size?: 'sm' | 'md';
  wrap?: boolean;
  className?: string;
}) {
  const sizeClass = size === 'md' ? 'text-sm' : 'text-[11px]';
  const shrinkClass = wrap ? 'max-w-full wrap-anywhere' : 'shrink-0';

  return (
    <span
      className={
        `inline-flex ${shrinkClass} items-center rounded-full border px-2 py-0.5 ` +
        `${sizeClass} font-medium ${toneClasses[tone]} ${className}`
      }
    >
      {children}
    </span>
  );
}

type ButtonBaseProps = {
  href?: string;
  onClick?: () => void;
  variant?: 'primary' | 'outline' | 'ghost';
  size?: 'sm' | 'md';
  disabled?: boolean;
  type?: 'button' | 'submit';
  className?: string;
  'aria-busy'?: boolean;
  'aria-describedby'?: string;
  'aria-pressed'?: boolean;
  title?: string;
};

export type ButtonProps =
  | (ButtonBaseProps & { iconOnly: true; 'aria-label': string; children: React.ReactNode })
  | (ButtonBaseProps & { iconOnly?: false; 'aria-label'?: string; children: React.ReactNode });

/**
 * Shared button. Passing href renders an anchor with the same styling.
 * Icon-only buttons MUST set iconOnly and provide aria-label (type-enforced) so they keep an accessible name; decorative children should be aria-hidden.
 */
export function Button({
  children,
  href,
  onClick,
  variant = 'outline',
  size = 'md',
  disabled,
  type = 'button',
  className = '',
  iconOnly = false,
  'aria-label': ariaLabel,
  'aria-busy': ariaBusy,
  'aria-describedby': ariaDescribedBy,
  'aria-pressed': ariaPressed,
  title,
}: ButtonProps) {
  const variants = {
    primary: 'bg-primary text-primary-foreground hover:bg-primary-dark',
    outline: 'border border-border bg-surface hover:bg-surface-muted',
    ghost: 'hover:bg-surface-muted',
  };
  const sizes = { sm: 'px-2.5 py-1 text-xs', md: 'px-3 py-1.5 text-sm' };
  const buttonClassName = `inline-flex min-h-11 w-full items-center gap-1.5 rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto ${variants[variant]} ${sizes[size]} ${className}${iconOnly ? ' justify-center' : ''}`;

  if (href !== undefined) {
    return (
      <a
        href={href}
        onClick={onClick}
        aria-label={ariaLabel}
        aria-busy={ariaBusy}
        aria-describedby={ariaDescribedBy}
        aria-pressed={ariaPressed}
        title={title}
        className={buttonClassName}
      >
        {children}
      </a>
    );
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      aria-busy={ariaBusy}
      aria-describedby={ariaDescribedBy}
      aria-pressed={ariaPressed}
      title={title}
      className={buttonClassName}
    >
      {children}
    </button>
  );
}

/** Defaults to a semantic section; use aria-labelledby to reference its heading. */
export function Card({
  children,
  className = '',
  as: Tag = 'section',
  tabIndex,
  role,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
}: {
  children: React.ReactNode;
  className?: string;
  as?: 'div' | 'li' | 'section' | 'article';
  tabIndex?: number;
  role?: React.HTMLAttributes<HTMLElement>['role'];
  'aria-label'?: string;
  'aria-labelledby'?: string;
}) {
  return (
    <Tag
      className={`rounded-card border border-border bg-surface p-4 ${className}`}
      tabIndex={tabIndex}
      role={role}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
    >
      {children}
    </Tag>
  );
}

export function PageHeader({
  title,
  description,
  avatar,
  actions,
}: {
  title: string;
  description?: string;
  avatar?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        {avatar}
        <div className="min-w-0">
          <h1 className="break-words text-xl font-bold tracking-tight">{title}</h1>
          {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
        </div>
      </div>
      {actions}
    </div>
  );
}

/** One way to say "this did not load", used everywhere instead of a blank screen. */
export function ErrorNote({
  children,
  onRetry,
}: {
  children: React.ReactNode;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-card border border-danger/30 bg-danger/5 p-4 text-sm text-danger sm:flex-row sm:items-center sm:justify-between"
    >
      <p>{children}</p>
      {onRetry && (
        <Button variant="outline" size="sm" className="w-full sm:w-auto" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}

export function EmptyNote({
  children,
  actions,
}: {
  children: React.ReactNode;
  actions?: React.ReactNode;
}) {
  const Tag = actions === undefined ? 'p' : 'div';

  return (
    <Tag
      role="status"
      className={`rounded-card border border-dashed border-border bg-surface text-center text-sm text-muted ${
        actions === undefined ? 'p-8' : 'p-4 sm:p-8'
      }`}
    >
      {children}
      {actions !== undefined && (
        <span className="mt-4 flex flex-col gap-3 sm:flex-row sm:justify-center sm:gap-4">
          {actions}
        </span>
      )}
    </Tag>
  );
}

export function Skeleton({
  rows = 3,
  decorative,
  label,
  'aria-label': ariaLabelProp,
  ariaLabel,
}: {
  rows?: number;
  decorative?: boolean;
  label?: string;
  'aria-label'?: string;
  ariaLabel?: string;
}) {
  const placeholders = Array.from({ length: rows }, (_, i) => (
    <div key={i} className="h-10 animate-pulse rounded bg-surface-muted/70" />
  ));

  if (decorative === true) {
    return (
      <div className="space-y-2" aria-hidden="true">
        {placeholders}
      </div>
    );
  }

  const accessibleLabel = label ?? ariaLabel ?? ariaLabelProp ?? 'Loading';
  return (
    <div
      className="space-y-2"
      role="status"
      aria-label={accessibleLabel}
      aria-busy="true"
      aria-live="polite"
    >
      {placeholders}
      <span className="sr-only">{accessibleLabel}</span>
    </div>
  );
}

/** Standard text-entry control shared by admin forms. */
export function Input({
  className = '',
  type = 'text',
  ...props
}: React.ComponentPropsWithoutRef<'input'>) {
  return (
    <input
      {...props}
      type={type}
      className={`min-h-11 rounded border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    />
  );
}

/** A text input with a built-in ✕ button that clears the value. */
export function ClearableInput({
  value,
  onChange,
  placeholder,
  className = '',
  wrapperClassName = '',
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  onKeyDown,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  wrapperClassName?: string;
  'aria-label'?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  disabled?: boolean;
}) {
  return (
    <div className={`relative min-w-0 flex-1 ${wrapperClassName}`}>
      <Input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        aria-invalid={ariaInvalid}
        disabled={disabled}
        className={`w-full pr-8 ${className}`}
      />
      {value !== '' && !disabled && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label={`Clear ${ariaLabel ?? 'input'}`}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted transition-colors hover:bg-surface-muted hover:text-foreground"
        >
          <X aria-hidden className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

/** A native dropdown, styled to match the other inputs. Reusable across forms. */
export function Select({
  value,
  onChange,
  options,
  className = '',
  'aria-label': ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  options: readonly (string | { value: string; label: string })[];
  className?: string;
  'aria-label'?: string;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={ariaLabel}
      className={`rounded border border-border bg-surface px-2 py-1.5 text-sm text-foreground focus:border-primary focus:outline-none ${className}`}
    >
      {options.map((option) => {
        const value = typeof option === 'string' ? option : option.value;
        const label = typeof option === 'string' ? option : option.label;
        return (
          <option key={value} value={value}>
            {label}
          </option>
        );
      })}
    </select>
  );
}

// TODO(responsive, COM-2144): Bring the two remaining controls up to the 44px
// touch-target minimum (audit 2026-12-18):
// - ClearableInput clear (✕) button: `p-1` plus a `h-3.5 w-3.5` icon gives an
//   approximately 22px target, with no `min-h-11`.
// - Select: `py-1.5 text-sm` with no `min-h-11` leaves it under 44px.
// node scripts/responsive-lint.mjs passes with 0 violations — fixed-width, grid, and
// whitespace classes are clean; these findings are touch-target-only (that script does
// not check touch targets) and are flagged for a follow-up fix.

// TODO(a11y-contrast, COM-2141): WCAG AA contrast / colour-only audit of the
// shared ui/* primitives (audit 2026-12-18). Contrast failures (normal text needs
// >= 4.5:1; large text and UI boundaries need >= 3:1):
// - PageHeader description and neutral Badge text: `text-muted` #64748b on
//   `bg-background` #f3f7fa = 4.42:1 (< 4.5:1) when rendered outside a white
//   surface (4.76:1 on `bg-surface`, so only the page-background context fails).
// - UI boundaries: `border-border` #e2e8f0 on `bg-surface` #ffffff = 1.23:1 and
//   on `bg-background` #f3f7fa = 1.14:1 (< 3:1) for Card, outline Button, Input,
//   Select and the dashed EmptyNote border.
// - Badge tone borders on `bg-surface`: primary/40 1.81:1, info/accent/40
//   1.45:1, success/40 1.59:1, warning/40 1.79:1, danger/40 2.08:1 (all < 3:1).
// - ErrorNote `border-danger/30` #eabbbb on `bg-surface` = 1.70:1 (< 3:1); its
//   text `text-danger` #b91c1c on `bg-danger/5` #fcf4f4 = 5.97:1 passes.
// - Skeleton `bg-surface-muted/70` (~#e9edf3) on `bg-surface` = 1.17:1 and on
//   `bg-background` = 1.09:1 (< 3:1) for the loading placeholder.
// Passing: Button primary `text-primary-foreground` on `bg-primary` 5.03:1,
// outline/ghost text-foreground 17.85:1, Input placeholder:text-muted on
// surface 4.76:1, ClearableInput clear icon text-muted on surface 4.76:1,
// Select text-foreground 17.85:1, Badge tone text on tint >= 4.68:1.
// Colour-only signalling: none found in this file — Badge always renders its
// children text next to the tone colour, ErrorNote has role="alert" + text,
// and Skeleton has sr-only text + aria-busy/aria-live; no status dots or
// icon-only colour indicators.
