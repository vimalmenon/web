import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { MemoryRouter, useInRouterContext } from 'react-router-dom';
import { ProfileScopeNotice } from '../components/ProfileScopeNotice';
import {
  AdminPageShell,
  Badge,
  Button,
  Card,
  EmptyNote,
  ErrorNote,
  Skeleton,
  Tabs,
} from '../components/ui';
import { getAgentLessonPrecedence, type AgentLessonPrecedence } from '../lib/agentSelfImprovement';
import {
  getUxCoverage,
  listUxSuggestionsForProfile,
  type UxCoverageResponse,
  type UxSuggestion,
} from '../lib/helios';
import { usePageProfile, type PageProfileScope } from '../lib/profileScope';
import { SCREENSHOT_LIBRARY_LINK } from '../nav/hubs';

function loadSuggestions(profile: string) {
  return listUxSuggestionsForProfile(profile, 'all');
}

function loadLessons(profile: string) {
  return getAgentLessonPrecedence('ux-designer', profile);
}

function useSectionData<T>(profile: string, load: (profile: string) => Promise<T>) {
  const [result, setResult] = useState<{ data: T } | { error: string } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void load(profile).then(
      (data) => {
        if (active) setResult({ data });
      },
      (error: unknown) => {
        if (active) setResult({ error: error instanceof Error ? error.message : String(error) });
      }
    );
    return () => {
      active = false;
    };
  }, [profile, load, attempt]);

  return {
    result,
    reload: () => {
      setResult(null);
      setAttempt((current) => current + 1);
    },
  };
}

function DataSection<T>({
  id,
  title,
  loadingLabel,
  request,
  children,
}: {
  id: string;
  title: string;
  loadingLabel: string;
  request: ReturnType<typeof useSectionData<T>>;
  children: (data: T) => ReactNode;
}) {
  const { result, reload } = request;
  return (
    <Card as="section" aria-labelledby={id} className="min-w-0 space-y-3 wrap-anywhere">
      <h2 id={id} className="text-lg font-semibold">
        {title}
      </h2>
      {result === null ? (
        <Skeleton label={loadingLabel} />
      ) : 'error' in result ? (
        <ErrorNote onRetry={reload}>{result.error}</ErrorNote>
      ) : (
        children(result.data)
      )}
    </Card>
  );
}

export default function UxDesignerPage() {
  const scope = usePageProfile();
  const Router = useInRouterContext() ? Fragment : MemoryRouter;
  return (
    <Router>
      <UxDesignerContent key={scope.profile} scope={scope} />
    </Router>
  );
}

function UxDesignerContent({ scope }: { scope: PageProfileScope }) {
  const coverage = useSectionData(scope.profile, getUxCoverage);
  const suggestions = useSectionData(scope.profile, loadSuggestions);
  const lessons = useSectionData(scope.profile, loadLessons);
  const [status, setStatus] = useState('all');

  function refresh() {
    coverage.reload();
    suggestions.reload();
    lessons.reload();
  }

  return (
    <AdminPageShell
      title="UX Designer"
      description="What the UX agent sees and proposes for the active profile."
      actions={
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <Button href="/screenshots" variant="outline">
            Screenshot library
          </Button>
          <Button onClick={refresh}>Refresh</Button>
        </div>
      }
      relatedLinks={[SCREENSHOT_LIBRARY_LINK]}
    >
      <ProfileScopeNotice
        profile={scope.profile}
        label={scope.label}
        mode={scope.error ? 'fallback' : 'scoped'}
        note={scope.error ?? scope.notice}
      />
      <div className="space-y-4">
        <DataSection
          id="coverage-heading"
          title="Coverage grid"
          loadingLabel="Loading coverage"
          request={coverage}
        >
          {(data) => <CoverageGrid data={data} label={scope.label} />}
        </DataSection>
        <DataSection
          id="suggestions-heading"
          title="Suggestions"
          loadingLabel="Loading suggestions"
          request={suggestions}
        >
          {(items) => (
            <Suggestions
              items={items}
              profile={scope.profile}
              status={status}
              onStatusChange={setStatus}
            />
          )}
        </DataSection>
        <DataSection
          id="lessons-heading"
          title="Lessons"
          loadingLabel="Loading lessons"
          request={lessons}
        >
          {(data) => <Lessons data={data} />}
        </DataSection>
      </div>
    </AdminPageShell>
  );
}

function CoverageGrid({ data, label }: { data: UxCoverageResponse; label: string }) {
  const specs = new Map(data.viewports.map((viewport) => [viewport.name, viewport]));
  return (
    <>
      <p className="text-sm text-muted">
        Captured {data.captured_cells} of {data.total_cells} cells ({data.coverage_pct}% coverage)
        across {data.total_screens} screens and {data.total_viewports} viewports.
      </p>
      {data.screens.length === 0 ? (
        <EmptyNote>No screens captured for this profile yet.</EmptyNote>
      ) : (
        <div
          role="region"
          aria-label="Scrollable coverage grid"
          tabIndex={0}
          className="min-w-0 max-w-full overflow-x-auto focus-visible:outline-2 focus-visible:outline-primary"
        >
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Coverage grid for {label}</caption>
            <thead>
              <tr className="border-b border-border align-top">
                <th scope="col" className="p-2">
                  Screen
                </th>
                {data.viewport_names.map((name) => {
                  const spec = specs.get(name);
                  return (
                    <th key={name} scope="col" className="p-2">
                      {name}
                      {spec && (
                        <span className="block font-normal text-muted">
                          {spec.width}×{spec.height}
                        </span>
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {data.screens.map((screen) => (
                <tr
                  key={screen.screen_id || screen.screen}
                  className="border-b border-border align-top"
                >
                  <th scope="row" className="p-2">
                    {screen.screen || screen.screen_id}
                    {screen.source_url && (
                      <span className="block break-words font-normal text-muted">
                        {screen.source_url}
                      </span>
                    )}
                  </th>
                  {data.viewport_names.map((name) => (
                    <td key={name} className="p-2">
                      {screen.viewports[name] ? (
                        <Badge tone="success">Captured</Badge>
                      ) : (
                        <Badge tone="danger">Missing</Badge>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

const suggestionStatuses = [
  { value: 'open', label: 'Open', tone: 'info' },
  { value: 'accepted', label: 'Accepted', tone: 'success' },
  { value: 'dismissed', label: 'Dismissed', tone: 'neutral' },
] as const;

function Suggestions({
  items,
  profile,
  status,
  onStatusChange,
}: {
  items: UxSuggestion[];
  profile: string;
  status: string;
  onStatusChange: (status: string) => void;
}) {
  const groups = suggestionStatuses.map(({ value, label }) => ({
    value,
    label,
    items: items.filter((item) => item.status === value),
  }));
  const filtered =
    status === 'all'
      ? [
          ...groups.flatMap((group) => group.items),
          ...items.filter((item) => !groups.some((group) => group.value === item.status)),
        ]
      : (groups.find((group) => group.value === status)?.items ?? []);

  return (
    <>
      <p className="text-sm text-muted">
        {groups.map(({ label, items }) => `${label}: ${items.length}`).join(' · ')}
      </p>
      {items.length === 0 ? (
        <EmptyNote>No suggestions for this profile yet.</EmptyNote>
      ) : (
        <>
          <Tabs
            aria-label="Suggestion status"
            value={status}
            onValueChange={onStatusChange}
            wrap
            options={[
              { value: 'all', label: `All (${items.length})` },
              ...groups.map(({ value, label, items }) => ({
                value,
                label: `${label} (${items.length})`,
              })),
            ]}
          />
          {filtered.length === 0 ? (
            <EmptyNote>No suggestions with this status.</EmptyNote>
          ) : (
            <ul className="space-y-3">
              {filtered.map((suggestion) => (
                <SuggestionCard key={suggestion.id} suggestion={suggestion} profile={profile} />
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}

function SuggestionCard({ suggestion, profile }: { suggestion: UxSuggestion; profile: string }) {
  const status = suggestionStatuses.find(({ value }) => value === suggestion.status);
  const evidence = suggestion.evidence_screenshot_ids ?? [];
  return (
    <Card as="li" className="min-w-0 space-y-2 text-sm">
      <h3 className="text-base font-semibold">{suggestion.title}</h3>
      <div className="flex flex-wrap gap-2">
        <Badge tone={status?.tone} wrap>
          {status?.label ?? suggestion.status}
        </Badge>
        <Badge wrap>Severity: {suggestion.severity || 'Not specified'}</Badge>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-muted">
        <span>Screen: {suggestion.screen?.trim() || 'Not specified'}</span>
        <span>Viewport: {suggestion.viewport?.trim() || 'Not specified'}</span>
        <span>Profile: {suggestion.profile || profile}</span>
      </div>
      <p className="break-words">{suggestion.description}</p>
      <div className="flex flex-wrap items-center gap-2">
        <span>Evidence screenshots:{evidence.length === 0 && ' none'}</span>
        {evidence.map((id) => (
          <Badge key={id} wrap>
            {id}
          </Badge>
        ))}
      </div>
      {suggestion.status === 'accepted' && (
        <div>
          <p>
            Accepted by {suggestion.accepted_by || 'unknown'}
            {suggestion.accepted_at && (
              <>
                {' '}
                on <time dateTime={suggestion.accepted_at}>{suggestion.accepted_at}</time>
              </>
            )}
          </p>
          {suggestion.created_identifier && (
            <a
              href={`/stories/${suggestion.created_identifier}`}
              className="inline-flex min-h-11 items-center text-primary underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Created story {suggestion.created_identifier}
            </a>
          )}
        </div>
      )}
      {suggestion.status === 'dismissed' && (
        <div>
          <p>Dismissed by {suggestion.dismissed_by || 'unknown'}</p>
          <p>Dismissal reason: {suggestion.reason || '—'}</p>
        </div>
      )}
    </Card>
  );
}

function Lessons({ data }: { data: AgentLessonPrecedence }) {
  const groups = data.groups.filter((group) => group.items.length > 0);
  if (!groups.length) return <EmptyNote>No lessons recorded for the UX Designer yet.</EmptyNote>;

  const scopeLabels = { profile: 'Profile', role: 'Role', shared: 'Shared' };
  return groups.map(({ scope, scope_id, items }) => (
    <div key={`${scope}:${scope_id}`} className="space-y-2">
      <h3 className="font-semibold">
        {scopeLabels[scope]} lessons{scope !== 'shared' && scope_id && ` (${scope_id})`}
      </h3>
      <ul className="space-y-3">
        {items.map((lesson) => (
          <Card key={lesson.id} as="li" className="min-w-0 space-y-2 text-sm">
            <p>{lesson.text}</p>
            <div className="flex flex-wrap gap-2">
              <Badge wrap>
                Scope: {lesson.scope}
                {lesson.scope_id && ` (${lesson.scope_id})`}
              </Badge>
              <Badge tone={lesson.status === 'active' ? 'success' : 'neutral'}>
                {lesson.status === 'active' ? 'Active' : 'Retired'}
              </Badge>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-muted">
              <span>Version {lesson.version}</span>
              <span>Evidence count: {lesson.evidence_count}</span>
              <span>Uses: {lesson.hit_count}</span>
            </div>
            <p>
              Provenance:{' '}
              {lesson.source_outcome_id || lesson.provenance.source_outcome_id || 'none'}
            </p>
            {lesson.evidence && <p>{lesson.evidence}</p>}
            {Object.entries(lesson.provenance).map(([key, value]) => (
              <p key={key}>
                {key}={value}
              </p>
            ))}
          </Card>
        ))}
      </ul>
    </div>
  ));
}
