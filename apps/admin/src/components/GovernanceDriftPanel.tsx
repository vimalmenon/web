import { useCallback, useEffect, useState } from 'react';
import {
  getGovernanceDrift,
  takeGovernanceSnapshot,
  type GovernanceDriftResponse,
} from '../lib/helios';
import { Badge, Button, Card, EmptyNote, ErrorNote, Skeleton } from './ui';

const INITIAL_VISIBLE = 5;

function formatTimestamp(iso: string): string {
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return iso;
  return new Date(parsed).toLocaleString();
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined) return '—';
  if (Array.isArray(value)) return value.join(', ') || '—';
  return String(value);
}

export default function GovernanceDriftPanel() {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [data, setData] = useState<GovernanceDriftResponse | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [takingSnapshot, setTakingSnapshot] = useState(false);

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const result = await getGovernanceDrift();
      setData(result);
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleTakeSnapshot = async () => {
    setTakingSnapshot(true);
    try {
      await takeGovernanceSnapshot();
      await load();
    } catch {
      // load() will set status to error if it fails
    } finally {
      setTakingSnapshot(false);
    }
  };

  if (status === 'loading') {
    return (
      <Card>
        <Skeleton rows={4} />
      </Card>
    );
  }

  if (status === 'error') {
    return (
      <Card>
        <ErrorNote onRetry={() => void load()}>Could not load governance drift.</ErrorNote>
      </Card>
    );
  }

  if (!data?.has_snapshot) {
    return (
      <Card>
        <EmptyNote>
          <p>No governance snapshot exists yet.</p>
          <Button
            variant="primary"
            className="mt-3 w-full sm:w-auto"
            disabled={takingSnapshot}
            onClick={() => void handleTakeSnapshot()}
          >
            Take snapshot
          </Button>
        </EmptyNote>
      </Card>
    );
  }

  const visibleItems = showAll ? data.items : data.items.slice(0, INITIAL_VISIBLE);
  const hasMore = data.items.length > INITIAL_VISIBLE;

  return (
    <Card>
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold sm:text-xl">Governance drift</h2>
        <Button
          size="sm"
          className="w-full sm:w-auto"
          disabled={takingSnapshot}
          onClick={() => void handleTakeSnapshot()}
        >
          Take snapshot
        </Button>
      </div>
      {data.snapshot_created_at && (
        <p className="mb-3 text-sm text-muted">
          Snapshot taken {formatTimestamp(data.snapshot_created_at)}
        </p>
      )}
      {data.items.length === 0 ? (
        <EmptyNote>No drift since last snapshot.</EmptyNote>
      ) : (
        <>
          <ul className="space-y-3">
            {visibleItems.map((item, index) => {
              const tone =
                item.kind === 'added' ? 'success' : item.kind === 'removed' ? 'danger' : 'info';
              const label =
                item.kind === 'added' ? 'Added' : item.kind === 'removed' ? 'Removed' : 'Changed';
              return (
                <li
                  key={`${item.story_id}-${item.field ?? index}`}
                  className="min-w-0 border-b border-border pb-3 last:border-b-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="min-w-0 break-words font-semibold">{item.story_id}</span>
                      <Badge tone={tone} size="md">
                        {label}
                      </Badge>
                    </div>
                    {item.kind === 'changed' && item.field && (
                      <p className="mt-1 min-w-0 break-words text-sm">
                        {item.field}: {formatValue(item.old_value)} → {formatValue(item.new_value)}
                      </p>
                    )}
                    <p className="mt-1 break-words text-sm text-muted">
                      {formatTimestamp(item.timestamp)}
                      {item.audit_ref && (
                        <>
                          {' '}
                          ·{' '}
                          <a
                            href={`#audit-${item.audit_ref}`}
                            className="inline-flex min-h-11 items-center text-primary hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                          >
                            View audit entry
                          </a>
                        </>
                      )}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
          {hasMore && (
            <Button className="mt-3 w-full" onClick={() => setShowAll((prev) => !prev)}>
              {showAll ? 'Show less' : `Show all (${data.items.length})`}
            </Button>
          )}
        </>
      )}
    </Card>
  );
}
