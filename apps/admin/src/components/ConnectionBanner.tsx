import { CloudOff, WifiOff } from 'lucide-react';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { useSelfHealth } from '../hooks/useSelfHealth';
import { Button } from './ui';

export default function ConnectionBanner() {
  const online = useNetworkStatus();
  const { error: healthError, refresh } = useSelfHealth(30000);

  if (!online) {
    return (
      <div
        className="flex flex-col gap-2 border-b border-danger/30 bg-danger/5 px-4 py-3 sm:flex-row sm:items-center"
        role="alert"
        aria-label="Offline"
      >
        <WifiOff aria-hidden className="h-5 w-5 shrink-0 text-danger" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">You&apos;re offline</p>
          <p className="text-xs text-muted">
            The admin console is showing cached content. Reconnect to resume live updates.
          </p>
        </div>
      </div>
    );
  }

  if (healthError) {
    return (
      <div
        className="flex flex-col gap-2 border-b border-danger/30 bg-danger/5 px-4 py-3 sm:flex-row sm:items-center"
        role="alert"
        aria-label="Backend unavailable"
      >
        <CloudOff aria-hidden className="h-5 w-5 shrink-0 text-danger" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">Backend unavailable</p>
          <p className="text-xs text-muted">Live updates are unavailable: {healthError}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="w-full sm:w-auto"
          onClick={() => void refresh()}
        >
          Retry
        </Button>
      </div>
    );
  }

  return null;
}
