export { Avatar } from './Avatar';
export type { AvatarProps } from './Avatar';
export { default as Breadcrumb } from './Breadcrumb';
export { default as DataTable } from './DataTable';
export type { Column } from './DataTable';
export { DismissibleActivable } from './DismissibleActivable';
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

export {
  Calendar,
  DatePicker,
  type DatePickerProps,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
};

import { X } from 'lucide-react';
import { type AriaRole, type ButtonHTMLAttributes, type ReactNode, type Ref, useId } from 'react';
import { Calendar } from './calendar';
import { DatePicker, type DatePickerProps } from './date-picker';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
} from './dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './dropdown-menu';
import { type RelatedLink, RelatedLinks } from './RelatedLinks';
import {
  Select as RadixSelect,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './select';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './tooltip';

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

type ButtonBaseProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  | 'type'
  | 'className'
  | 'children'
  | 'aria-label'
  | 'aria-busy'
  | 'aria-describedby'
  | 'aria-controls'
  | 'aria-expanded'
  | 'aria-haspopup'
  | 'aria-pressed'
  | 'disabled'
  | 'onClick'
  | 'role'
  | 'title'
> & {
  href?: string;
  onClick?: () => void;
  variant?: 'primary' | 'outline' | 'ghost' | 'unstyled';
  size?: 'sm' | 'md';
  disabled?: boolean;
  fullWidth?: boolean;
  type?: 'button' | 'submit';
  className?: string;
  ariaLabel?: string;
  'aria-label'?: string;
  'aria-busy'?: boolean;
  'aria-describedby'?: string;
  'aria-controls'?: string;
  'aria-expanded'?: boolean;
  'aria-haspopup'?: boolean | 'menu' | 'listbox' | 'tree' | 'grid' | 'dialog';
  'aria-pressed'?: boolean;
  role?: AriaRole;
  ref?: Ref<HTMLButtonElement>;
  title?: string;
};

export type ButtonProps =
  | (ButtonBaseProps & { iconOnly: true; ariaLabel: string; children: ReactNode })
  | (ButtonBaseProps & { iconOnly?: false; ariaLabel?: string; children: ReactNode });

/**
 * Shared button. Passing href renders an anchor with the same styling.
 * Icon-only buttons MUST set iconOnly and provide ariaLabel (type-enforced), which renders as aria-label.
 * Decorative children should be aria-hidden.
 */
export function Button({
  children,
  href,
  onClick,
  variant = 'outline',
  size = 'md',
  disabled,
  fullWidth,
  type = 'button',
  className = '',
  iconOnly = false,
  ariaLabel,
  'aria-label': ariaLabelProp,
  'aria-busy': ariaBusy,
  'aria-describedby': ariaDescribedBy,
  'aria-controls': ariaControls,
  'aria-expanded': ariaExpanded,
  'aria-haspopup': ariaHaspopup,
  'aria-pressed': ariaPressed,
  role,
  ref,
  title,
  ...rest
}: ButtonProps) {
  const accessibleLabel = ariaLabel ?? ariaLabelProp;
  const variants = {
    primary: 'bg-primary text-primary-foreground hover:bg-primary-dark',
    outline: 'border border-border bg-surface hover:bg-surface-muted',
    ghost: 'hover:bg-surface-muted',
    unstyled: '',
  };
  const sizes = { sm: 'px-2.5 py-1 text-xs', md: 'px-3 py-1.5 text-sm' };
  const widthClass =
    fullWidth === true ? 'w-full' : fullWidth === false ? 'w-auto' : 'w-full sm:w-auto';
  const buttonClassName = `inline-flex min-h-11 ${widthClass} items-center gap-1.5 rounded-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${className}${iconOnly ? ' min-w-11 justify-center focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-primary' : ''}`;

  if (href !== undefined) {
    return (
      <a
        ref={ref as Ref<HTMLAnchorElement>}
        href={href}
        onClick={onClick}
        aria-label={accessibleLabel}
        aria-busy={ariaBusy}
        aria-describedby={ariaDescribedBy}
        aria-controls={ariaControls}
        aria-expanded={ariaExpanded}
        aria-haspopup={ariaHaspopup}
        aria-pressed={ariaPressed}
        role={role}
        title={title}
        className={buttonClassName}
      >
        {children}
      </a>
    );
  }

  return (
    <button
      ref={ref}
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={accessibleLabel}
      aria-busy={ariaBusy}
      aria-describedby={ariaDescribedBy}
      aria-controls={ariaControls}
      aria-expanded={ariaExpanded}
      aria-haspopup={ariaHaspopup}
      aria-pressed={ariaPressed}
      role={role}
      title={title}
      className={buttonClassName}
      {...rest}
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
  'data-testid': testId,
}: {
  children: React.ReactNode;
  className?: string;
  as?: 'div' | 'li' | 'section' | 'article';
  tabIndex?: number;
  role?: React.HTMLAttributes<HTMLElement>['role'];
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'data-testid'?: string;
}) {
  return (
    <Tag
      className={`rounded-card border border-border bg-surface p-4 ${className}`}
      tabIndex={tabIndex}
      role={role}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      data-testid={testId}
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
    <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        {avatar}
        <div className="min-w-0">
          <h1 className="break-words text-xl font-bold tracking-tight">{title}</h1>
          {description && <p className="mt-0.5 break-words text-sm text-muted">{description}</p>}
        </div>
      </div>
      {actions}
    </header>
  );
}

export type AdminPageShellProps = {
  title: string;
  description?: string;
  avatar?: ReactNode;
  actions?: ReactNode;
  /** Optional breadcrumb slot; AppShell already renders the global Breadcrumb for admin routes. */
  breadcrumb?: ReactNode;
  relatedLinks: RelatedLink[];
  relatedLabel?: string;
  children: ReactNode;
  className?: string;
};

export function AdminPageShell({
  actions,
  avatar,
  breadcrumb,
  children,
  className,
  description,
  relatedLabel,
  relatedLinks,
  title,
}: AdminPageShellProps) {
  return (
    <div className={`min-w-0 w-full max-w-full ${className ?? ''}`.trim()}>
      {breadcrumb}
      <PageHeader title={title} description={description} avatar={avatar} actions={actions} />
      <RelatedLinks links={relatedLinks} aria-label={relatedLabel} />
      {children}
    </div>
  );
}

export const PageShell = AdminPageShell;
export type PageShellProps = AdminPageShellProps;

export function EmptyNote({
  children,
  action,
  actions,
}: {
  children?: React.ReactNode;
  action?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  const hasSlot = action !== undefined || actions !== undefined;
  const Tag = hasSlot ? 'div' : 'p';
  const hasMessage = children != null && (typeof children !== 'string' || children.trim() !== '');

  return (
    <Tag
      role="status"
      aria-live="polite"
      className={`break-words rounded-card border border-dashed border-border bg-surface text-center text-sm text-muted ${
        hasSlot ? 'p-4 sm:p-8' : 'p-8'
      }`}
    >
      {hasMessage ? children : 'Nothing here yet.'}
      {hasSlot && (
        <span className="mt-4 flex flex-col gap-3 sm:flex-row sm:justify-center sm:gap-4">
          {action}
          {actions}
        </span>
      )}
    </Tag>
  );
}

const DEFAULT_ERROR_TEXT = 'Something went wrong. Please try again.';

function hasErrorContent(node: React.ReactNode): boolean {
  if (node == null || typeof node === 'boolean') return false;
  if (typeof node === 'string') return node.trim() !== '';
  if (Array.isArray(node)) return node.some(hasErrorContent);
  return true;
}

/** One way to say "this did not load", used everywhere instead of a blank screen. */
export function ErrorNote({
  children,
  onRetry,
  className = '',
}: {
  children?: React.ReactNode;
  onRetry?: () => void;
  className?: string;
}) {
  const hasContent = hasErrorContent(children);

  return (
    <div
      role="alert"
      aria-live="assertive"
      className={`flex flex-col gap-3 rounded-card border border-danger bg-danger/5 p-4 text-sm text-danger sm:flex-row sm:items-center sm:justify-between ${className}`.trim()}
    >
      <p className="min-w-0 break-words">{hasContent ? children : DEFAULT_ERROR_TEXT}</p>
      {onRetry && (
        <Button variant="outline" size="sm" className="w-full sm:w-auto" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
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
    <div
      key={i}
      aria-hidden="true"
      className="pointer-events-none select-none h-10 animate-pulse rounded bg-muted/70"
    />
  ));

  if (decorative === true) {
    return (
      <div className="space-y-2 pointer-events-none select-none" aria-hidden="true">
        {placeholders}
      </div>
    );
  }

  const accessibleLabel = label ?? ariaLabel ?? ariaLabelProp ?? 'Loading';
  return (
    <div
      className="space-y-2 pointer-events-none select-none"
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

const FIELD_CLASSES =
  'min-h-11 rounded border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-danger';

/** Standard text-entry control shared by admin forms. */
export function Input({
  className = '',
  type = 'text',
  ...props
}: React.ComponentPropsWithoutRef<'input'>) {
  return <input {...props} type={type} className={`${FIELD_CLASSES} ${className}`} />;
}

export function DateInput(props: Omit<React.ComponentPropsWithoutRef<'input'>, 'type'>) {
  // Use react-day-picker in a Popover; no native date input fallback is rendered.
  return (
    <DatePicker
      id={props.id}
      value={String(props.value ?? '')}
      min={props.min === undefined ? undefined : String(props.min)}
      max={props.max === undefined ? undefined : String(props.max)}
      disabled={props.disabled}
      className={props.className}
      placeholder={props.placeholder}
      aria-label={props['aria-label']}
      aria-labelledby={props['aria-labelledby']}
      aria-describedby={props['aria-describedby']}
      aria-invalid={Boolean(props['aria-invalid'] && props['aria-invalid'] !== 'false')}
      aria-busy={props['aria-busy'] === true || props['aria-busy'] === 'true'}
      onChange={(value) => {
        const field = { value, name: props.name ?? '' };
        props.onChange?.({
          target: field,
          currentTarget: field,
          type: 'change',
        } as React.ChangeEvent<HTMLInputElement>);
      }}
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

const EMPTY_OPTION_VALUE = '__admin_select_empty__';

export function Select({
  id,
  disabled,
  value,
  onChange,
  options,
  className,
  contentClassName,
  viewportClassName,
  label,
  error,
  placeholder,
  'aria-label': ariaLabel,
  'aria-busy': ariaBusy,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  'aria-labelledby': ariaLabelledBy,
}: {
  id?: string;
  disabled?: boolean;
  value: string;
  onChange: (value: string) => void;
  options: readonly (string | { value: string; label: string })[];
  className?: string;
  contentClassName?: string;
  viewportClassName?: string;
  label?: string;
  error?: string;
  placeholder?: string;
  'aria-label'?: string;
  'aria-busy'?: boolean;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
  'aria-labelledby'?: string;
}) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const errorId = `${selectId}-error`;
  const normalizedOptions = options.map((option) =>
    typeof option === 'string' ? { value: option, label: option } : option
  );
  const mappedValue =
    value === '' && normalizedOptions.some((option) => option.value === '')
      ? EMPTY_OPTION_VALUE
      : value;
  const select = (
    <RadixSelect
      value={mappedValue}
      onValueChange={(next) => onChange(next === EMPTY_OPTION_VALUE ? '' : next)}
      disabled={disabled}
    >
      <SelectTrigger
        id={selectId}
        className={className}
        aria-label={ariaLabel}
        aria-busy={ariaBusy}
        aria-describedby={
          error ? [ariaDescribedBy, errorId].filter(Boolean).join(' ') : ariaDescribedBy
        }
        aria-invalid={ariaInvalid || error ? true : undefined}
        aria-labelledby={ariaLabelledBy}
      >
        <SelectValue placeholder={placeholder ?? 'Select an option'} />
      </SelectTrigger>
      <SelectContent className={contentClassName} viewportClassName={viewportClassName}>
        {normalizedOptions.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value === '' ? EMPTY_OPTION_VALUE : option.value}
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </RadixSelect>
  );

  if (!label && !error) return select;

  return (
    <div className="min-w-0">
      {label && ariaLabel === undefined && ariaLabelledBy === undefined && (
        <label htmlFor={selectId} className="mb-1 block text-sm font-medium text-muted">
          {label}
        </label>
      )}
      {select}
      {error && (
        <p id={errorId} role="alert" className="mt-1 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

// WCAG AA contrast verified (COM-4035): palette tokens and solid tone borders meet AA (normal text >= 4.5:1; UI boundaries >= 3:1).
