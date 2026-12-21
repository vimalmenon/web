import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  EmptyNote,
  ErrorNote,
  PageHeader,
  Select,
  Skeleton,
} from '../components/ui';
import {
  createStoryFromSuggestion,
  dismissSiteSuggestion,
  listSiteSuggestions,
  runSiteSuggestions,
  SITES,
  type Site,
  type SiteSuggestion,
  type SiteSuggestionAgent,
  type SiteSuggestionStatus,
} from '../lib/siteSuggestions';

const statuses = ['new', 'story_created', 'dismissed'] as const;
const statusLabels = { new: 'New', story_created: 'Story created', dismissed: 'Dismissed' };
const statusTones = { new: 'info', story_created: 'success', dismissed: 'neutral' } as const;
const impactTones = { high: 'danger', medium: 'warning', low: 'neutral' } as const;
const pageTitles: Record<SiteSuggestionAgent, string> = {
  seo: 'SEO',
  'content-strategist': 'Content Strategy',
};
const pageDescriptions: Record<SiteSuggestionAgent, string> = {
  seo: 'Review SEO suggestions from the site-review agent and turn them into stories.',
  'content-strategist':
    'Review content strategy suggestions from the site-review agent and turn them into stories.',
};

const siteOptions = [
  { value: '', label: 'All sites' },
  ...SITES.map((value) => ({ value, label: value })),
];
const statusOptions = [
  { value: '', label: 'All statuses' },
  ...statuses.map((value) => ({ value, label: statusLabels[value] })),
];

const linkClass =
  'inline-flex min-h-11 max-w-full items-center rounded text-primary underline wrap-anywhere ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

type RowUpdate = Pick<SiteSuggestion, 'status'> & Partial<Pick<SiteSuggestion, 'story_identifier'>>;
type RowAction = { pending: boolean; error?: string };

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

export default function SiteSuggestionsPage({ agent }: { agent: SiteSuggestionAgent }) {
  const filterId = useId();
  const [site, setSite] = useState<Site | ''>('');
  const [status, setStatus] = useState<SiteSuggestionStatus | ''>('');
  const [rows, setRows] = useState<SiteSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [actions, setActions] = useState<Record<string, RowAction | undefined>>({});
  const [run, setRun] = useState<{ site: Site; error?: string } | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const pendingListUpdates = useRef<Map<string, RowUpdate> | null>(null);

  const running = run !== null && run.error === undefined;
  const reload = () => setRevision((current) => current + 1);

  useEffect(() => {
    let active = true;
    const updates = new Map<string, RowUpdate>();
    pendingListUpdates.current = updates;
    setLoading(true);
    setListError(null);

    async function load() {
      try {
        const params: Parameters<typeof listSiteSuggestions>[0] = { agent };
        if (site) params.site = site;
        if (status) params.status = status;
        const items = await listSiteSuggestions(params);
        if (active) {
          // A list response can race a successful row action; keep the confirmed change.
          setRows(items.map((item) => ({ ...item, ...updates.get(item.id) })));
        }
      } catch (error) {
        if (active) setListError(errorMessage(error, 'Could not load suggestions.'));
      } finally {
        if (active) {
          pendingListUpdates.current = null;
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      active = false;
      pendingListUpdates.current = null;
    };
  }, [agent, site, status, revision]);

  async function runNow(target: Site) {
    if (running) return;
    setRun({ site: target });
    setAnnouncement('');

    try {
      const { created } = await runSiteSuggestions(target);
      setAnnouncement(
        `${target}: ${created} ${created === 1 ? 'suggestion' : 'suggestions'} created.`
      );
      setRun(null);
      reload();
    } catch (error) {
      setRun({ site: target, error: errorMessage(error, 'Could not run suggestions.') });
    }
  }

  async function updateRow(id: string, action: 'create' | 'dismiss') {
    setActions((current) => ({ ...current, [id]: { pending: true } }));

    try {
      let update: RowUpdate;
      if (action === 'create') {
        const { identifier } = await createStoryFromSuggestion(id);
        update = { status: 'story_created', story_identifier: identifier };
      } else {
        await dismissSiteSuggestion(id);
        update = { status: 'dismissed' };
      }

      pendingListUpdates.current?.set(id, update);
      setRows((current) => current.map((row) => (row.id === id ? { ...row, ...update } : row)));
      setActions((current) => ({ ...current, [id]: undefined }));
    } catch (error) {
      const fallback =
        action === 'create' ? 'Could not create a story.' : 'Could not dismiss suggestion.';
      setActions((current) => ({
        ...current,
        [id]: { pending: false, error: errorMessage(error, fallback) },
      }));
    }
  }

  const groups = SITES.map((groupSite) => ({
    site: groupSite,
    items: rows.filter(
      (row) =>
        row.agent === agent &&
        row.site === groupSite &&
        (!site || row.site === site) &&
        (!status || row.status === status)
    ),
  })).filter((group) => group.items.length > 0);

  return (
    <div className="min-w-0 space-y-4 wrap-anywhere">
      <PageHeader title={pageTitles[agent]} description={pageDescriptions[agent]} />

      <Card as="div" className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="flex min-w-0 flex-col gap-1">
          <label className="text-sm font-medium" htmlFor={`${filterId}-site`}>
            Site
          </label>
          <Select
            id={`${filterId}-site`}
            className="w-full min-w-0"
            value={site}
            options={siteOptions}
            onChange={(value) => setSite((value || '') as Site | '')}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <label className="text-sm font-medium" htmlFor={`${filterId}-status`}>
            Status
          </label>
          <Select
            id={`${filterId}-status`}
            className="w-full min-w-0"
            value={status}
            options={statusOptions}
            onChange={(value) => setStatus(statuses.find((option) => option === value) ?? '')}
          />
        </div>
      </Card>

      <Card aria-labelledby={`${filterId}-run`} className="min-w-0 space-y-3">
        <h2 id={`${filterId}-run`} className="font-semibold">
          Run suggestions
        </h2>
        <ul className="space-y-3">
          {SITES.map((target) => (
            <li
              key={target}
              className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="min-w-0 break-words">{target}</span>
              <Button
                ariaLabel={`Run now for ${target}`}
                aria-busy={running && run?.site === target}
                disabled={running}
                onClick={() => void runNow(target)}
              >
                Run now
              </Button>
            </li>
          ))}
        </ul>
        <p role="status" aria-live="polite" aria-label="Run result" className="text-sm text-muted">
          {announcement}
        </p>
        {run?.error && <ErrorNote onRetry={() => void runNow(run.site)}>{run.error}</ErrorNote>}
      </Card>

      {loading ? (
        <Skeleton label="Loading site suggestions" />
      ) : listError ? (
        <ErrorNote onRetry={reload}>{listError}</ErrorNote>
      ) : groups.length === 0 ? (
        <EmptyNote>No suggestions match the selected filters.</EmptyNote>
      ) : (
        groups.map((group) => (
          <section key={group.site} aria-label={group.site} className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="min-w-0 break-words font-semibold">{group.site}</h2>
              <Badge>
                {group.items.length} {group.items.length === 1 ? 'suggestion' : 'suggestions'}
              </Badge>
            </div>
            <ul className="space-y-3">
              {group.items.map((row) => {
                const action = actions[row.id];
                return (
                  <Card key={row.id} as="li" className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="min-w-0 break-words font-semibold">{row.title}</h3>
                      <Badge tone={statusTones[row.status]}>{statusLabels[row.status]}</Badge>
                    </div>
                    <p className="min-w-0 break-words text-sm text-muted">{row.category}</p>
                    <p className="min-w-0 break-words text-sm">{row.detail}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={impactTones[row.impact]}>{row.impact} impact</Badge>
                    </div>
                    {/^https?:\/\//i.test(row.page_url) ? (
                      <a
                        href={row.page_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={linkClass}
                      >
                        {row.page_url}
                      </a>
                    ) : (
                      <p className="min-w-0 break-words text-sm">{row.page_url}</p>
                    )}
                    {row.story_identifier && (
                      <p className="min-w-0 break-words">
                        <span>Story: </span>
                        <Link
                          to={`/stories/${encodeURIComponent(row.story_identifier)}`}
                          className={linkClass}
                        >
                          {row.story_identifier}
                        </Link>
                      </p>
                    )}
                    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                      <Button
                        disabled={action?.pending || row.status !== 'new'}
                        onClick={() => void updateRow(row.id, 'create')}
                      >
                        Create story
                      </Button>
                      <Button
                        disabled={action?.pending || row.status !== 'new'}
                        onClick={() => void updateRow(row.id, 'dismiss')}
                      >
                        Dismiss
                      </Button>
                    </div>
                    {action?.error && <ErrorNote>{action.error}</ErrorNote>}
                  </Card>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
