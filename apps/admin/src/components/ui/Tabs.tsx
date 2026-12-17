import type { KeyboardEvent, ReactNode } from 'react';
import { useRef } from 'react';
import type { LucideIcon } from 'lucide-react';
import { NavLink } from 'react-router-dom';

interface TabOptionBase {
  label: ReactNode;
  icon?: LucideIcon;
  disabled?: boolean;
  activeClassName?: string;
}

export interface TabOption<T extends string | number> extends TabOptionBase {
  value: T;
}

export interface TabLinkOption extends TabOptionBase {
  to: string;
}

const containerClassName =
  'flex w-full max-w-full gap-1 overflow-x-auto rounded-card border border-border bg-surface p-1';
const itemClassName =
  'inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50';
const inactiveClassName = 'text-muted hover:text-foreground';
const activeClassName = 'bg-primary text-primary-foreground';

export function Tabs<T extends string | number>({
  options,
  value,
  onValueChange,
  className = '',
  grow = false,
  gridMobile = false,
  scrollable = false,
  'aria-label': ariaLabel,
}: {
  options: readonly TabOption<T>[];
  value: T;
  onValueChange: (value: T) => void;
  className?: string;
  grow?: boolean;
  gridMobile?: boolean;
  scrollable?: boolean;
  'aria-label': string;
}) {
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const moveSelection = (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    let direction = 0;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') direction = 1;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') direction = -1;
    if (event.key === 'Home') {
      event.preventDefault();
      const index = options.findIndex((option) => !option.disabled);
      if (index >= 0) selectAndFocus(index);
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      for (let index = options.length - 1; index >= 0; index -= 1) {
        if (!options[index].disabled) {
          selectAndFocus(index);
          return;
        }
      }
      return;
    }
    if (direction === 0) return;

    event.preventDefault();
    for (let offset = 1; offset <= options.length; offset += 1) {
      const index = (currentIndex + direction * offset + options.length) % options.length;
      if (!options[index].disabled) {
        selectAndFocus(index);
        return;
      }
    }
  };

  const selectAndFocus = (index: number) => {
    const option = options[index];
    if (!option || option.disabled) return;
    onValueChange(option.value);
    requestAnimationFrame(() => {
      tabRefs.current[index]?.focus();
    });
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`${gridMobile ? 'flex w-full flex-wrap [&>*]:w-[calc(50%-0.125rem)] sm:w-fit sm:flex-nowrap [&>*]:sm:w-auto' : scrollable ? 'flex w-full flex-nowrap gap-1 overflow-x-auto sm:w-fit' : containerClassName} ${
        grow && !gridMobile ? 'w-full' : ''
      } ${className}`}
    >
      {options.map((option, index) => {
        const selected = option.value === value;
        const Icon = option.icon;

        return (
          <button
            key={String(option.value)}
            ref={(element) => {
              tabRefs.current[index] = element;
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            disabled={option.disabled}
            onClick={() => onValueChange(option.value)}
            onKeyDown={(event) => moveSelection(event, index)}
            className={`${itemClassName} ${grow ? 'flex-1' : ''} ${
              selected ? (option.activeClassName ?? activeClassName) : inactiveClassName
            }`}
          >
            {Icon && <Icon aria-hidden className="h-4 w-4" />}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function TabLinks({
  options,
  className = '',
  grow = false,
  gridMobile = false,
  scrollable = false,
  'aria-label': ariaLabel,
}: {
  options: readonly TabLinkOption[];
  className?: string;
  grow?: boolean;
  gridMobile?: boolean;
  scrollable?: boolean;
  'aria-label': string;
}) {
  return (
    <nav
      aria-label={ariaLabel}
      className={`${gridMobile ? 'flex w-full flex-wrap [&>*]:w-[calc(50%-0.125rem)] sm:w-fit sm:flex-nowrap [&>*]:sm:w-auto' : scrollable ? 'flex w-full flex-nowrap gap-1 overflow-x-auto sm:w-fit' : containerClassName} ${
        grow && !gridMobile ? 'w-full' : ''
      } ${className}`}
    >
      {options.map(({ label, to, icon: Icon, disabled, activeClassName: active }) => (
        <NavLink
          key={to}
          to={to}
          aria-disabled={disabled || undefined}
          onClick={(event) => {
            if (disabled) event.preventDefault();
          }}
          tabIndex={disabled ? -1 : undefined}
          className={({ isActive }) =>
            `${itemClassName} ${grow ? 'flex-1' : ''} ${
              isActive ? (active ?? activeClassName) : inactiveClassName
            } ${disabled ? 'pointer-events-none opacity-50' : ''}`
          }
        >
          {Icon && <Icon aria-hidden className="h-4 w-4" />}
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

// TODO(a11y-contrast, COM-2141): WCAG AA contrast / colour-only audit of
// Tabs.tsx (audit 2026-12-18). Contrast failures:
// - Container `border-border` #e2e8f0 on `bg-surface` #ffffff = 1.23:1 and on
//   `bg-background` #f3f7fa = 1.14:1 (< 3:1 UI boundary) for both Tabs and
//   TabLinks.
// - Passing: inactive `text-muted` on `bg-surface` 4.76:1, active
//   `text-primary-foreground` on `bg-primary` 5.03:1, focus
//   focus-visible:outline-primary on surface/background 5.36:1 / 4.97:1.
// Colour-only signalling violation: active Tabs/TabLinks tabs are distinguished
// only by colour/background fill (`bg-primary text-primary-foreground` vs
// `text-muted`) with no non-colour visual cue (underline, icon, weight); active
// state is exposed via aria-selected/aria-current and text labels, so assistive
// tech is covered but sighted colour-blind users get no non-colour signal.
