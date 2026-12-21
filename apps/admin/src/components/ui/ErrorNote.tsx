import type { ReactNode } from 'react';
import { Button } from './index';

const DEFAULT_ERROR_TEXT = 'Something went wrong. Please try again.';

function hasErrorContent(node: ReactNode): boolean {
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
  children?: ReactNode;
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
