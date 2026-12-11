import { RefreshCw, X } from 'lucide-react';
import { useServiceWorkerUpdate } from '../hooks/useServiceWorkerUpdate';
import { Button } from './ui';

export default function UpdatePromptBanner() {
  const { updateAvailable, dismiss, reload } = useServiceWorkerUpdate();

  if (!updateAvailable) return null;

  return (
    <div
      className="flex flex-col gap-2 border-b border-border bg-surface px-4 py-3 sm:flex-row sm:items-center"
      role="region"
      aria-label="New version available"
    >
      <RefreshCw aria-hidden className="h-5 w-5 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">New version available</p>
        <p className="text-xs text-muted">A new build is ready. Reload to update.</p>
      </div>
      <div className="flex w-full items-center gap-2 sm:w-auto">
        <Button variant="primary" size="sm" className="w-full sm:w-auto" onClick={reload}>
          Reload
        </Button>
        <button
          type="button"
          aria-label="Dismiss update prompt"
          className="grid min-h-11 min-w-11 place-items-center rounded-lg text-muted hover:bg-surface-muted hover:text-foreground sm:min-h-0 sm:min-w-0"
          onClick={dismiss}
        >
          <X aria-hidden className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
