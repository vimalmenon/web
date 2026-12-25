import { type ComponentPropsWithoutRef, type HTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

export function Breadcrumb({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return <nav aria-label="Breadcrumb" className={cn('flex', className)} {...props} />;
}

export function BreadcrumbList({ className, ...props }: HTMLAttributes<HTMLOListElement>) {
  return (
    <ol
      className={cn(
        'flex flex-wrap items-center gap-1 text-xs text-muted sm:gap-2 sm:text-sm md:gap-3',
        className
      )}
      {...props}
    />
  );
}

export function BreadcrumbItem({ className, ...props }: HTMLAttributes<HTMLLIElement>) {
  return <li className={cn('inline-flex items-center', className)} {...props} />;
}

export function BreadcrumbLink({
  className,
  asChild = false,
  children,
  ...props
}: ComponentPropsWithoutRef<'a'> & { asChild?: boolean }) {
  if (asChild && children) {
    const child = children as React.ReactElement<{ className?: string }>;
    return (
      <child.type
        {...child.props}
        className={cn(
          'inline-flex min-h-11 items-center gap-1 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:gap-1.5',
          child.props.className,
          className
        )}
      />
    );
  }

  return (
    <a
      className={cn(
        'inline-flex min-h-11 items-center gap-1 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:gap-1.5',
        className
      )}
      {...props}
    >
      {children}
    </a>
  );
}

export function BreadcrumbPage({ className, ...props }: ComponentPropsWithoutRef<'span'>) {
  return (
    <span
      aria-disabled="true"
      aria-current="page"
      className={cn('inline-flex items-center gap-1 sm:gap-1.5', className)}
      {...props}
    />
  );
}

export function BreadcrumbSeparator({
  children,
  className,
  ...props
}: ComponentPropsWithoutRef<'li'>) {
  return (
    <li role="presentation" aria-hidden="true" className={cn('text-muted', className)} {...props}>
      {children ?? '/'}
    </li>
  );
}

export function BreadcrumbEllipsis({ className, ...props }: ComponentPropsWithoutRef<'span'>) {
  return (
    <span
      role="presentation"
      aria-hidden="true"
      className={cn('flex h-9 w-9 items-center justify-center', className)}
      {...props}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-4 w-4"
      >
        <circle cx="12" cy="12" r="1" />
        <circle cx="19" cy="12" r="1" />
        <circle cx="5" cy="12" r="1" />
      </svg>
      <span className="sr-only">More</span>
    </span>
  );
}
