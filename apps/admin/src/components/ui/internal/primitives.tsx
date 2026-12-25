import { type AriaRole, type ButtonHTMLAttributes, type ReactNode, type Ref } from 'react';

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
  const sizeClass = size === 'md' ? 'text-sm' : 'text-xs';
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
