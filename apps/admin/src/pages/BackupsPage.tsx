import { useEffect, useState } from 'react';
import {
  Badge,
  Card,
  EmptyNote,
  ErrorNote,
  PageHeader,
  Skeleton,
  type Tone,
} from '../components/ui';
import { listBackupHistory, type BackupHistoryItem } from '../lib/backups';

/** Map a backup status to a human-readable label and a shared Badge tone. */
export function backupStatusDisplay(status?: string | null): { label: string; tone: Tone } {
  switch ((status ?? '').trim().toLowerCase()) {
    case 'success':
    case 'succeeded':
    case 'completed':
      return { label: 'Success', tone: 'success' };
    case 'failed':
    case 'failure':
    case 'error':
      return { label: 'Failed', tone: 'danger' };
    case 'running':
    case 'in_progress':
      return { label: 'Running', tone: 'info' };
    case 'requested':
    case 'pending':
    case 'restore_requested':
      return { label: 'Pending', tone: 'warning' };
    default: {
      const trimmed = (status ?? '').trim();
      return { label: trimmed ? trimmed : 'Unknown', tone: 'neutral' };
    }
  }
}

export default function BackupsPage() {
  const [items, setItems] = useState<BackupHistoryItem[]>([]);
  const [state, setState] = useState<'loading' | 'error' | 'ready'>('loading');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setState('loading');
    listBackupHistory()
      .then((records) => {
        if (!active) return;
        setItems(records);
        setState('ready');
      })
      .catch(() => {
        if (active) setState('error');
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  return (
    <>
      <PageHeader title="Backups" description="Backup history for the homelab cluster." />
      {state === 'loading' ? (
        <Skeleton rows={4} label="Loading backup history" />
      ) : state === 'error' ? (
        <ErrorNote onRetry={() => setReloadKey((key) => key + 1)}>
          Unable to load backup history.
        </ErrorNote>
      ) : items.length === 0 ? (
        <EmptyNote>No backups yet.</EmptyNote>
      ) : (
        <Card className="min-w-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Backup history</caption>
              <thead>
                <tr className="border-b border-border text-xs text-muted">
                  <th scope="col" className="py-2 pr-3 font-medium">
                    Name
                  </th>
                  <th scope="col" className="py-2 pr-3 font-medium">
                    Schedule
                  </th>
                  <th scope="col" className="py-2 pr-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="py-2 font-medium">
                    Created
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((backup, index) => {
                  const { label, tone } = backupStatusDisplay(backup.status);
                  return (
                    <tr
                      key={backup.id ?? backup.name ?? index}
                      className="border-b border-border last:border-0"
                    >
                      <th scope="row" className="break-words py-2 pr-3 font-medium">
                        {backup.name}
                      </th>
                      <td className="break-words py-2 pr-3 text-muted">{backup.schedule ?? '—'}</td>
                      <td className="py-2 pr-3">
                        <Badge tone={tone} wrap>
                          {label}
                        </Badge>
                      </td>
                      <td className="break-words py-2 text-muted">{backup.created_at ?? '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  );
}
