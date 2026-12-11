import { usePushNotifications } from '../hooks/usePushNotifications';
import { formatDate } from '../lib/helios';
import { Badge, Button, Card, EmptyNote, ErrorNote, PageHeader, Skeleton } from '../components/ui';

const PERMISSION_TONE = {
  granted: 'success',
  denied: 'danger',
  default: 'neutral',
  prompt: 'neutral',
  unsupported: 'warning',
} as const;

export default function NotificationsPage() {
  const { permission, subscribed, subscriptions, loading, busy, error, enable, disable, remove } =
    usePushNotifications();

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Notifications"
        description="Opt in to receive push notifications from the admin console on this device."
      />

      {error && <ErrorNote>{error}</ErrorNote>}

      <Card className="mt-4">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">Current device</h3>
            <Badge tone={PERMISSION_TONE[permission]}>{permission}</Badge>
          </div>

          <p className="text-sm text-muted">
            This device is {subscribed ? 'subscribed' : 'not subscribed'} to push notifications.
          </p>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button
              variant="primary"
              className="w-full sm:w-auto"
              onClick={() => void enable()}
              disabled={
                permission === 'denied' || permission === 'unsupported' || busy || subscribed
              }
            >
              Enable notifications
            </Button>

            {subscribed && (
              <Button
                variant="outline"
                className="w-full sm:w-auto"
                onClick={() => void disable()}
                disabled={busy}
              >
                Disable notifications
              </Button>
            )}
          </div>

          {permission === 'denied' && (
            <p className="text-sm text-muted">
              Your browser has blocked notifications. Re-enable them in your browser settings to opt
              in.
            </p>
          )}
        </div>
      </Card>

      <Card className="mt-4">
        <h3 className="mb-3 font-semibold">Registered devices</h3>

        {loading ? (
          <Skeleton rows={2} />
        ) : subscriptions.length === 0 ? (
          <EmptyNote>No devices registered yet</EmptyNote>
        ) : (
          <ul className="space-y-3">
            {subscriptions.map((subscription) => (
              <li
                key={subscription.id}
                className="flex flex-col gap-2 border-t border-border pt-3 first:border-t-0 first:pt-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 break-words text-sm">
                  <code className="break-words font-mono text-xs text-muted">
                    {subscription.endpoint}
                  </code>
                  <p className="mt-1 text-xs text-muted">
                    Registered {subscription.created_at ? formatDate(subscription.created_at) : '—'}
                  </p>
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full sm:w-auto"
                  onClick={() => void remove(subscription.id)}
                  disabled={busy}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
