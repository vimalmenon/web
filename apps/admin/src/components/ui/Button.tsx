import type { ReactNode } from 'react';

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
  | (ButtonBaseProps & { iconOnly: true; 'aria-label': string; children: ReactNode })
  | (ButtonBaseProps & { iconOnly?: false; 'aria-label'?: string; children: ReactNode });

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
  const buttonClassName = `inline-flex min-h-11 w-full items-center gap-1.5 rounded-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto ${variants[variant]} ${sizes[size]} ${className}${iconOnly ? ' min-w-11 justify-center focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-primary' : ''}`;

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
