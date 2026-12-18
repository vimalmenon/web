import { useEffect, useState } from 'react';
import { DatabaseBackup, Download, Loader2, RotateCcw } from 'lucide-react';
import { Badge, Button, Card, EmptyNote, ErrorNote, PageHeader, Skeleton } from '../components/ui';
import {
  backupDownloadUrl,
  createBackup,
  listBackupHistory,
  restoreBackup,
  type BackupHistoryItem,
} from '../lib/backups';

export default function BackupsPage() {
  const [history, setHistory] = useState<BackupHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [triggering, setTriggering] = useState(false);
  const [triggerError, setTriggerError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<BackupHistoryItem | null>(null);
  const [restoring, setRestoring] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setHistory(await listBackupHistory());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load backup history.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleTrigger() {
    if (triggering) return;
    setTriggering(true);
    setTriggerError(null);
    try {
      await createBackup();
      await load();
    } catch (err) {
      setTriggerError(err instanceof Error ? err.message : 'Failed to trigger backup.');
    } finally {
      setTriggering(false);
    }
  }

  async function handleRestore(item: BackupHistoryItem) {
    if (!item.id) return;
    setRestoring(true);
    setActionError(null);
    try {
      await restoreBackup(item.id);
      setRestoreTarget(null);
      await load();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to restore backup.');
    } finally {
      setRestoring(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Backups"
        description="Database backup history — trigger, download, and restore snapshots."
        actions={
          <Button
            variant="primary"
            onClick={() => void handleTrigger()}
            disabled={triggering}
            className="min-h-11 w-full sm:w-auto"
          >
            <DatabaseBackup aria-hidden className="h-4 w-4" />
            {triggering ? 'Starting backup…' : 'Trigger backup'}
          </Button>
        }
      />
      {triggerError && <ErrorNote>{triggerError}</ErrorNote>}
      {loading ? (
        <Skeleton rows={4} label="Loading backups" />
      ) : error ? (
        <ErrorNote onRetry={() => void load()}>Could not load backup history: {error}</ErrorNote>
      ) : history.length === 0 ? (
        <EmptyNote>No backups yet. Trigger a backup to get started.</EmptyNote>
      ) : (
        <>
          {actionError && <ErrorNote>{actionError}</ErrorNote>}
          <Card className="min-w-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr>
                    <th scope="col" className="px-3 py-2 text-xs uppercase text-muted">
                      Name
                    </th>
                    <th scope="col" className="px-3 py-2 text-xs uppercase text-muted">
                      Schedule
                    </th>
                    <th scope="col" className="px-3 py-2 text-xs uppercase text-muted">
                      Status
                    </th>
                    <th scope="col" className="px-3 py-2 text-xs uppercase text-muted">
                      Created
                    </th>
                    <th scope="col" className="px-3 py-2 text-xs uppercase text-muted">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((item, idx) => {
                    const key = item.id ?? item.name ?? String(idx);
                    const label = item.name || item.id || 'backup';
                    const status = String(
                      item.status ??
                        (item.healthy === false
                          ? 'unhealthy'
                          : item.healthy
                            ? 'healthy'
                            : 'unknown')
                    );
                    return (
                      <tr key={key} className="border-t border-border">
                        <td className="px-3 py-2 break-words font-medium">{item.name}</td>
                        <td className="px-3 py-2 break-words text-muted">
                          {item.schedule ?? 'Manual'}
                        </td>
                        <td className="px-3 py-2">
                          <Badge
                            tone={
                              item.healthy === false || status.toLowerCase().includes('fail')
                                ? 'danger'
                                : 'success'
                            }
                          >
                            {status}
                          </Badge>
                        </td>
                        <td className="px-3 py-2 break-words text-muted">
                          {item.created_at ?? '—'}
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              className="min-h-11"
                              onClick={() => setRestoreTarget(item)}
                              disabled={!item.id || restoring}
                              aria-label={'Restore ' + label}
                            >
                              <RotateCcw aria-hidden className="h-4 w-4" />
                              Restore
                            </Button>
                            <a
                              href={item.id ? backupDownloadUrl(item.id) : undefined}
                              aria-label={'Download ' + label}
                              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded border border-border text-muted hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            >
                              <Download aria-hidden className="h-4 w-4" />
                            </a>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
          {restoreTarget && (
            <Card className="mt-4">
              <p>{`Restore backup "${restoreTarget.name || restoreTarget.id}"? This overwrites current data.`}</p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <Button
                  variant="primary"
                  className="min-h-11 w-full sm:w-auto"
                  onClick={() => void handleRestore(restoreTarget)}
                  disabled={restoring}
                  aria-label={'Confirm restore ' + (restoreTarget.name || restoreTarget.id)}
                >
                  {restoring ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : null}
                  {restoring ? 'Restoring…' : 'Confirm restore'}
                </Button>
                <Button
                  variant="outline"
                  className="min-h-11 w-full sm:w-auto"
                  onClick={() => setRestoreTarget(null)}
                  disabled={restoring}
                >
                  Cancel
                </Button>
              </div>
            </Card>
          )}
        </>
      )}
    </>
  );
}
