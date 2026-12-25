import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAuditEntries, type AuditEntry } from '../lib/helios';
import { Badge, Card, ClearableInput, EmptyNote, ErrorNote, Select, Skeleton } from './ui';

function fieldTone(field: string): 'neutral' | 'info' | 'warning' {
  switch (field) {
    case 'priority':
      return 'warning';
    case 'state':
      return 'info';
    case 'parent':
    case 'epic':
      return 'neutral';
    default:
      return 'neutral';
  }
}

function sourceTone(source: string): 'neutral' | 'info' {
  return source === 'ui' ? 'info' : 'neutral';
}

function formatValue(value: string | null): string {
  if (value === null || value === undefined) return '—';
  return value;
}

function formatTimestamp(iso: string): string {
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return iso;
  return new Date(parsed).toLocaleString();
}

export default function GovernanceHistoryPanel() {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [storyFilter, setStoryFilter] = useState('');
  const [actorFilter, setActorFilter] = useState('');

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      // Fetch all entries (the endpoint defaults to limit=50)
      const data = await getAuditEntries('all');
      setEntries(data);
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Extract unique actors for the filter dropdown
  const actors = useMemo(() => {
    const unique = new Set(entries.map((e) => e.actor));
    return ['', ...Array.from(unique).sort()];
  }, [entries]);

  // Apply filters
  const filteredEntries = useMemo(() => {
    let result = entries;
    if (storyFilter.trim()) {
      result = result.filter((e) => e.story_id === storyFilter.trim());
    }
    if (actorFilter) {
      result = result.filter((e) => e.actor === actorFilter);
    }
    return result;
  }, [entries, storyFilter, actorFilter]);

  if (status === 'loading') {
    return (
      <Card>
        <Skeleton rows={4} label="Loading governance history" />
      </Card>
    );
  }

  if (status === 'error') {
    return (
      <Card>
        <ErrorNote onRetry={() => void load()}>Could not load governance history.</ErrorNote>
      </Card>
    );
  }

  return (
    <Card aria-label="Governance history">
      <h2 className="mb-3 text-lg font-semibold">Governance History</h2>

      {/* Filter row: stacks on mobile, flex-row on desktop */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="w-full sm:w-auto sm:flex-1">
          <ClearableInput
            value={storyFilter}
            onChange={setStoryFilter}
            placeholder="Filter by story ID (e.g. COM-123)"
            aria-label="Filter by story ID"
            className="min-h-11"
          />
        </div>
        <div className="w-full sm:w-auto sm:min-w-[200px]">
          <Select
            value={actorFilter}
            onChange={setActorFilter}
            options={actors}
            placeholder="All actors"
            aria-label="Filter by actor"
            className="min-h-11"
          />
        </div>
      </div>

      {/* Result count announcement for screen readers */}
      <div className="sr-only" role="status" aria-live="polite">
        {filteredEntries.length} {filteredEntries.length === 1 ? 'entry' : 'entries'} found
      </div>

      {filteredEntries.length === 0 ? (
        <EmptyNote>
          {entries.length === 0
            ? 'No governance changes recorded yet.'
            : 'No entries match the current filters.'}
        </EmptyNote>
      ) : (
        <ul className="space-y-3">
          {filteredEntries.map((entry) => (
            <li key={entry.id} className="rounded border border-border bg-surface-muted p-3">
              <div className="flex flex-wrap items-start gap-2">
                <Badge tone={fieldTone(entry.field)}>{entry.field}</Badge>
                <Badge tone={sourceTone(entry.source)}>{entry.source}</Badge>
                {entry.story_id && (
                  <span className="text-sm font-medium text-foreground">{entry.story_id}</span>
                )}
              </div>
              <div className="mt-2 text-sm">
                <span className="text-muted">{formatValue(entry.old_value)}</span>
                <span className="mx-2 text-muted">→</span>
                <span className="font-medium text-foreground">{formatValue(entry.new_value)}</span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
                <span>{entry.actor}</span>
                <span>•</span>
                <time dateTime={entry.created_at}>{formatTimestamp(entry.created_at)}</time>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
