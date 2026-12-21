import { useEffect, useState } from 'react';
import { getScopeAuditEvents, type ScopeAuditEvent } from '../lib/oracle';
import { Badge, Card, EmptyNote, ErrorNote, Skeleton } from './ui';

export default function ScopeChangeFeed() {
  const [events, setEvents] = useState<ScopeAuditEvent[] | null>(null);
  const [error, setError] = useState(false);

  const load = async () => {
    setError(false);
    try {
      setEvents(await getScopeAuditEvents());
    } catch {
      setError(true);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (events === null) {
    if (error) {
      return (
        <ErrorNote onRetry={() => void load()}>Could not load scope change history.</ErrorNote>
      );
    }
    return <Skeleton rows={3} />;
  }
  if (events.length === 0) return <EmptyNote>No scope changes recorded yet.</EmptyNote>;

  return (
    <Card>
      <h3 className="text-sm font-medium">Scope changes</h3>
      <ul className="mt-3 space-y-3">
        {events.map((event) => {
          const isDuplicate = event.event_type === 'duplicate_flag_resolution';
          const decision = event.decision ?? event.action;
          return (
            <li key={event.id} className="min-w-0 space-y-1.5">
              <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-center">
                {isDuplicate ? (
                  <Badge tone={decision === 'merged' ? 'warning' : 'neutral'} wrap>
                    Duplicate flag {decision ?? 'resolved'}
                  </Badge>
                ) : (
                  <Badge>
                    v{event.from_version} → v{event.to_version}
                  </Badge>
                )}
                <span className="break-words text-sm font-medium">{event.actor}</span>
                <span className="text-xs text-muted">
                  {event.changed_at ? new Date(event.changed_at).toLocaleString() : 'Unknown time'}
                </span>
              </div>

              {isDuplicate && (
                <p className="break-words wrap-anywhere text-sm text-muted">
                  {event.request_id} ↔ {event.candidate_request_id}
                  {event.merged_into && <> · merged into {event.merged_into}</>}
                </p>
              )}

              {event.reason && (
                <p className="break-words text-sm text-foreground">{event.reason}</p>
              )}

              {!isDuplicate && (
                <div className="flex flex-wrap gap-1.5 break-words">
                  {event.in_scope.added.map((item) => (
                    <Badge key={`in-added-${item}`} tone="success">
                      + {item}
                    </Badge>
                  ))}
                  {event.in_scope.removed.map((item) => (
                    <Badge key={`in-removed-${item}`} tone="danger">
                      − {item}
                    </Badge>
                  ))}
                  {event.out_of_scope.added.map((item) => (
                    <Badge key={`out-added-${item}`} tone="info">
                      out + {item}
                    </Badge>
                  ))}
                  {event.out_of_scope.removed.map((item) => (
                    <Badge key={`out-removed-${item}`} tone="warning">
                      out − {item}
                    </Badge>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
