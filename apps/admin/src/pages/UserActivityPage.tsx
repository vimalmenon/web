import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  EmptyNote,
  ErrorNote,
  Input,
  PageHeader,
  Select,
} from '../components/ui';
import { queryActivity } from '../lib/helios';
import type { UserActivityEvent } from '../lib/helios';

const EVENT_TYPES = [
  { value: '', label: 'All types' },
  'auth_login',
  'auth_logout',
  'page_view',
  'interaction',
  'error',
  'session_end',
  'session_close',
] as const;

const TIME_RANGES = [
  { value: '15', label: '15 minutes' },
  { value: '60', label: '1 hour' },
  { value: '360', label: '6 hours' },
  { value: '1440', label: '24 hours' },
] as const;

function eventTime(event: UserActivityEvent): string {
  if (event.ts != null) return new Date(event.ts / 1_000_000).toLocaleString();
  if (event.timestamp) return new Date(event.timestamp).toLocaleString();
  return 'Unknown time';
}

function eventDetail(event: UserActivityEvent): string {
  return event.page || event.element || event.message || 'No details';
}

function eventUser(event: UserActivityEvent): string | null {
  return event.user?.email || event.user?.username || event.user?.id || null;
}

export default function UserActivityPage() {
  const [user, setUser] = useState('');
  const [type, setType] = useState('');
  const [page, setPage] = useState('');
  const [since, setSince] = useState('60');
  const [events, setEvents] = useState<UserActivityEvent[] | null>(null);
  const [query, setQuery] = useState('');
  const [total, setTotal] = useState(0);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const search = async () => {
    setLoading(true);
    setError(false);

    try {
      const result = await queryActivity({
        user: user || undefined,
        type: type || undefined,
        page: page || undefined,
        since_minutes: Number(since),
      });

      setEvents(result.events);
      setQuery(result.query);
      setTotal(result.total);
      setSearched(true);
    } catch {
      setEvents(null);
      setError(true);
      setSearched(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full">
      <PageHeader
        title="User Activity"
        description="Browse frontend user-activity events by user, type, page, and time."
      />

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-muted sm:min-w-40">
          User
          <Input
            aria-label="User"
            value={user}
            onChange={(e) => setUser(e.target.value)}
            className="w-full"
          />
        </label>

        <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-muted sm:min-w-40">
          Type
          <Select
            aria-label="Type"
            value={type}
            onChange={setType}
            options={EVENT_TYPES}
            className="min-h-11"
          />
        </label>

        <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-muted sm:min-w-40">
          Page
          <Input
            aria-label="Page"
            value={page}
            onChange={(e) => setPage(e.target.value)}
            className="w-full"
          />
        </label>

        <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-muted sm:min-w-40">
          Time range
          <Select
            aria-label="Time range"
            value={since}
            onChange={setSince}
            options={TIME_RANGES}
            className="min-h-11"
          />
        </label>

        <Button
          variant="primary"
          onClick={() => void search()}
          disabled={loading}
          className="h-11 w-full sm:w-auto"
        >
          {loading ? 'Loading…' : 'Search'}
        </Button>
      </div>

      {error && <ErrorNote>Could not load activity.</ErrorNote>}

      {searched && !error && events !== null && (
        <div className="mt-4">
          <p className="text-xs text-muted">
            {total} event{total === 1 ? '' : 's'}
            {query && (
              <code className="ml-2 break-all rounded bg-surface-muted px-1.5 py-0.5 font-mono">
                {query}
              </code>
            )}
          </p>

          {events.length === 0 ? (
            <EmptyNote>No activity events found.</EmptyNote>
          ) : (
            <ul className="mt-2 space-y-2">
              {events.map((event, index) => (
                <Card as="li" key={`${event.ts ?? event.timestamp ?? event.type}-${index}`}>
                  <div className="flex flex-wrap items-start gap-2">
                    <Badge tone={event.type === 'error' ? 'danger' : 'info'}>{event.type}</Badge>
                    <span className="break-words text-xs text-muted">{eventTime(event)}</span>
                    {eventUser(event) && (
                      <span className="break-words text-xs text-muted">{eventUser(event)}</span>
                    )}
                  </div>
                  <p className="mt-2 break-words text-sm text-foreground">{eventDetail(event)}</p>
                </Card>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

// TODO(a11y-contrast, COM-2141): WCAG AA contrast / colour-only audit of
// UserActivityPage.tsx (audit 2026-12-18). Contrast failures:
// - Filter labels and event count `text-muted` #64748b on `bg-background`
//   #f3f7fa = 4.42:1 (< 4.5:1) outside white Cards.
// - Query `<code>` with `bg-surface-muted` #e2e8f0 inside the text-muted
//   paragraph inherits text-muted -> 3.86:1 (< 4.5:1).
// - `border-border` #e2e8f0 on `bg-surface` #ffffff = 1.23:1 (< 3:1 UI
//   boundary) for Card/input borders.
// Passing: text-muted on bg-surface 4.76:1, text-foreground 17.85:1, Badge
// tone text (danger/info) >= 4.68:1.
// Colour-only signalling: none found — event type Badges carry text labels
// ("error" and other types); no colour-only indicator.
