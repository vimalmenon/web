import type * as React from 'react';
import type { ReactNode } from 'react';
import { type RelatedLink, RelatedLinks } from '../RelatedLinks';
import { Button } from './primitives';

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
