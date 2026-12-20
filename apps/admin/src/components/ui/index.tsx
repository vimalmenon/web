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
  primary: 'border-primary bg-primary/5 text-primary',
  info: 'border-info bg-accent/5 text-info',
  success: 'border-success bg-success/5 text-success-dark',
  warning: 'border-warning bg-warning/5 text-warning',
  danger: 'border-danger bg-danger/5 text-danger',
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
  const buttonClassName = `inline-flex min-h-11 w-full items-center gap-1.5 rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto ${variants[variant]} ${sizes[size]} ${className}${iconOnly ? ' min-w-11 justify-center' : ''}`;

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
          {description && <p className="mt-0.5 break-words text-sm text-muted">{description}</p>}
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
      className="flex flex-col gap-3 rounded-card border border-danger bg-danger/5 p-4 text-sm text-danger sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="min-w-0 break-words">{children}</p>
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
      className={`break-words rounded-card border border-dashed border-border bg-surface text-center text-sm text-muted ${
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
    <div key={i} aria-hidden="true" className="h-10 animate-pulse rounded bg-muted/70" />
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
      className={`min-h-11 rounded border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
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
        className={`w-full pr-12 ${className}`}
      />
      {value !== '' && !disabled && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label={`Clear ${ariaLabel ?? 'input'}`}
          className="absolute right-0 top-1/2 grid min-h-11 min-w-11 -translate-y-1/2 place-items-center rounded-full text-muted transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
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
      className={`min-h-11 rounded border border-border bg-surface px-2 py-1.5 text-sm text-foreground focus:border-primary focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary ${className}`}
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

// WCAG AA contrast verified (COM-4035): palette tokens and solid tone borders meet AA (normal text >= 4.5:1; UI boundaries >= 3:1).
