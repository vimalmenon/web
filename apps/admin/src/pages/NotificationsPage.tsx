import { useCallback, useEffect, useState } from 'react';
import { Bell, RefreshCw, Trash2 } from 'lucide-react';

import { usePushNotifications } from '../hooks/usePushNotifications';
import {
  deleteNotificationHistory,
  formatDate,
  listNotificationHistory,
  sendCustomNotification,
  sendTestNotification,
} from '../lib/helios';
import type { NotificationRecord } from '../lib/helios';
import {
  Badge,
  Button,
  Card,
  ClearableInput,
  EmptyNote,
  ErrorNote,
  PageHeader,
  RelatedLinks,
  Skeleton,
  Tabs,
} from '../components/ui';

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
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ sent: number; failed: number } | null>(null);
  const [testError, setTestError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sendSuccess, setSendSuccess] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [history, setHistory] = useState<NotificationRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'send' | 'devices' | 'history'>('send');

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError(null);

    try {
      setHistory(await listNotificationHistory());
    } catch (err) {
      setHistoryError(err instanceof Error ? err.message : 'Failed to load notification history');
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  const handleDeleteHistory = async (id: string) => {
    if (!window.confirm('Delete this notification from history?')) return;
    const previous = history;
    setDeletingId(id);
    setDeleteError(null);
    setHistory((current) => current.filter((n) => n.id !== id));
    try {
      await deleteNotificationHistory(id);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Failed to delete notification');
      setHistory(previous);
      await loadHistory();
    } finally {
      setDeletingId(null);
    }
  };

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const handleSendTest = async () => {
    setTesting(true);
    setTestResult(null);
    setTestError(null);

    try {
      const result = await sendTestNotification();
      setTestResult(result);
    } catch (err) {
      setTestError(err instanceof Error ? err.message : 'Failed to send test notification');
    } finally {
      setTesting(false);
    }
  };

  const handleSendCustom = async () => {
    setSending(true);
    setSendSuccess(null);
    setSendError(null);

    try {
      const result = await sendCustomNotification(title.trim(), message.trim());
      setSendSuccess(
        `Sent to ${result.sent} device(s)${result.failed > 0 ? ` (${result.failed} failed)` : ''}.`
      );
      setTitle('');
      setMessage('');
      await loadHistory();
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Failed to send notification');
    } finally {
      setSending(false);
    }
  };

  const testResultMessage = testResult
    ? `Test notification sent to ${testResult.sent} device(s)${
        testResult.failed > 0 ? ` (${testResult.failed} failed)` : ''
      }.`
    : null;

  return (
    <div className="mx-auto w-full">
      <PageHeader
        title="Your notifications"
        description="Opt in to receive push notifications from the admin console on this device."
      />
      <RelatedLinks links={[{ to: '/alerts', label: 'System alerts', icon: Bell }]} />

      {error && <ErrorNote>{error}</ErrorNote>}

      <Tabs
        aria-label="Notification sections"
        options={[
          { value: 'send', label: 'Send' },
          { value: 'devices', label: 'Devices' },
          { value: 'history', label: 'History' },
        ]}
        value={activeTab}
        onValueChange={setActiveTab}
        grow
        className="mt-4 w-full"
      />

      {activeTab === 'send' && (
        <Card className="mt-4">
          <div className="flex flex-col gap-3">
            <h3 className="font-semibold">Send custom notification</h3>

            <ClearableInput
              value={title}
              onChange={(value) => setTitle(value.slice(0, 120))}
              placeholder="Title"
              aria-label="Notification title"
              className="px-3 py-2"
              disabled={sending}
            />

            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Message"
              aria-label="Notification message"
              maxLength={1000}
              rows={4}
              disabled={sending}
              className="w-full rounded-card border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none disabled:opacity-60"
            />

            <p className="text-right text-xs text-muted">{message.length}/1000</p>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="primary"
                className="w-full sm:w-auto"
                onClick={() => void handleSendCustom()}
                disabled={title.trim() === '' || message.trim() === '' || sending}
              >
                Send notification
              </Button>
            </div>

            {sendError ? (
              <ErrorNote>{sendError}</ErrorNote>
            ) : sendSuccess ? (
              <p className="text-sm text-green-600 dark:text-green-400">{sendSuccess}</p>
            ) : null}
          </div>
        </Card>
      )}

      {activeTab === 'devices' && (
        <>
          <Card className="mt-4">
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold">Current device</h3>
                <Badge tone={PERMISSION_TONE[permission]}>{permission}</Badge>
              </div>

              {permission === 'unsupported' && (
                <p className="text-sm text-muted">
                  Push notifications need the admin app installed to your Home Screen to work on
                  this device (iOS 16.4+).
                </p>
              )}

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

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Button
                  variant="outline"
                  className="w-full sm:w-auto"
                  onClick={() => void handleSendTest()}
                  disabled={testing || busy}
                >
                  Send test notification
                </Button>
              </div>

              {testError ? (
                <ErrorNote>{testError}</ErrorNote>
              ) : testResultMessage ? (
                <p className="text-sm text-green-600 dark:text-green-400">{testResultMessage}</p>
              ) : null}

              {permission === 'denied' && (
                <p className="text-sm text-muted">
                  Your browser has blocked notifications. Re-enable them in your browser settings to
                  opt in.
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
                        Registered{' '}
                        {subscription.created_at ? formatDate(subscription.created_at) : '—'}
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
        </>
      )}

      {activeTab === 'history' && (
        <Card className="mt-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold">Notification history</h3>
              {!historyLoading && !historyError && <Badge tone="neutral">{history.length}</Badge>}
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-full sm:w-auto"
              onClick={() => void loadHistory()}
              disabled={historyLoading}
            >
              <RefreshCw aria-hidden className="h-3.5 w-3.5" />
              {historyLoading ? 'Refreshing…' : 'Refresh'}
            </Button>
          </div>

          {deleteError && <ErrorNote>{deleteError}</ErrorNote>}

          {historyLoading ? (
            <Skeleton rows={3} />
          ) : historyError ? (
            <ErrorNote>{historyError}</ErrorNote>
          ) : history.length === 0 ? (
            <EmptyNote>No notifications sent yet</EmptyNote>
          ) : (
            <ul className="divide-y divide-border">
              {history.map((notification) => (
                <li key={notification.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <p className="break-words font-medium">{notification.title}</p>
                      <p className="break-words whitespace-pre-wrap text-sm text-foreground">
                        {notification.body}
                      </p>
                      <p className="mt-1 break-words text-xs text-muted">
                        <span>{notification.sender}</span>
                        <span aria-hidden="true"> · </span>
                        <time>
                          {notification.created_at ? formatDate(notification.created_at) : '—'}
                        </time>
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full sm:w-auto"
                      onClick={() => void handleDeleteHistory(notification.id)}
                      disabled={deletingId === notification.id}
                    >
                      <Trash2 aria-hidden className="h-3.5 w-3.5" />
                      {deletingId === notification.id ? 'Deleting…' : 'Delete'}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </div>
  );
}
