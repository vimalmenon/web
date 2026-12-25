import { useEffect, useId, useState } from 'react';
import {
  getProfileTimeline,
  type ScopeProfile,
  type ScopeProfileTimelineEvent,
} from '../lib/oracle';
import { profileLabel } from '../lib/profileLabels';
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
  const headingId = useId();
  const [items, setItems] = useState<ScopeProfileTimelineEvent[] | null>(null);
  const [error, setError] = useState(false);

  const load = async () => {
    setItems(null);
    setError(false);
    try {
      setItems(await getProfileTimeline(profile.name));
    } catch {
      setError(true);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.name]);

  return (
    <Card className="mt-4" aria-labelledby={headingId}>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between md:gap-3">
        <div>
          <h4 id={headingId} className="text-base font-semibold">
            Change history — {profileLabel(profile.name, [profile])}
          </h4>
          <a
            href="#scope-audit-log"
            className="inline-flex min-h-11 items-center rounded-sm px-0 text-sm underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:px-1"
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
            <Skeleton rows={3} label="Loading change history" />
          )
        ) : items.length === 0 ? (
          <EmptyNote>No change history for this profile yet.</EmptyNote>
        ) : (
          <ol aria-label="Change history events" className="space-y-4">
            {items.map((event) => {
              const kind = eventKind(event);
              return (
                <li key={event.id} className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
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
                    className="inline-flex min-h-11 items-center rounded-sm px-0 text-xs underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:px-1"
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
