import { useEffect, useState } from 'react';
import {
  getProfileTimeline,
  type ScopeProfile,
  type ScopeProfileTimelineEvent,
} from '../lib/oracle';
import { Badge, Button, Card, EmptyNote, ErrorNote, Skeleton } from './ui';

const kindLabels: Record<
  string,
  { label: string; tone: 'success' | 'neutral' | 'primary' | 'warning' | 'info' }
> = {
  creation: { label: 'Created', tone: 'success' },
  edit: { label: 'Edit', tone: 'neutral' },
  activation: { label: 'Activation', tone: 'primary' },
  rollback: { label: 'Rollback', tone: 'warning' },
  approval: { label: 'Approval', tone: 'info' },
};

function eventKind(event: ScopeProfileTimelineEvent) {
  return kindLabels[event.kind] ?? { label: event.kind || event.action, tone: 'neutral' as const };
}

export default function ScopeProfileTimeline({
  profile,
  onClose,
}: {
  profile: ScopeProfile;
  onClose?: () => void;
}) {
  const [items, setItems] = useState<ScopeProfileTimelineEvent[] | null>(null);
  const [error, setError] = useState(false);

  const load = async () => {
    setItems(null);
    setError(false);
    try {
      const response = await getProfileTimeline(profile.name);
      setItems(response.items);
    } catch {
      setError(true);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.name]);

  return (
    <Card className="mt-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="text-base font-semibold">
            Change history — {profile.label || profile.name}
          </h4>
          <a
            href="#scope-audit-log"
            className="inline-flex min-h-11 items-center text-sm underline"
          >
            View audit log
          </a>
        </div>
        {onClose && (
          <Button variant="ghost" size="sm" aria-label="Close history" onClick={onClose}>
            Close
          </Button>
        )}
      </div>
      <div className="mt-4">
        {items === null ? (
          error ? (
            <ErrorNote onRetry={() => void load()}>Could not load change history.</ErrorNote>
          ) : (
            <Skeleton rows={3} />
          )
        ) : items.length === 0 ? (
          <EmptyNote>No change history for this profile yet.</EmptyNote>
        ) : (
          <ol className="space-y-4">
            {items.map((event) => {
              const kind = eventKind(event);
              return (
                <li key={event.id} className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={kind.tone}>{kind.label}</Badge>
                    <span className="break-words font-medium">{event.actor}</span>
                    <time dateTime={event.timestamp ?? undefined} className="text-xs text-muted">
                      {event.timestamp
                        ? new Date(event.timestamp).toLocaleString()
                        : 'Unknown time'}
                    </time>
                    {event.to_version > 0 && (
                      <Badge>
                        {event.from_version > 0
                          ? `v${event.from_version} → v${event.to_version}`
                          : `v${event.to_version}`}
                      </Badge>
                    )}
                  </div>
                  <p className="break-words text-sm">{event.summary}</p>
                  {event.reason && <p className="break-words text-sm text-muted">{event.reason}</p>}
                  <a
                    href="#scope-audit-log"
                    aria-label={`View audit log entry ${event.id}`}
                    className="inline-flex min-h-11 items-center text-xs underline"
                  >
                    Audit log
                  </a>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </Card>
  );
}
