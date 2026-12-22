import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  CircleDot,
  Columns3,
  Layers3,
  List,
  Map,
  RefreshCw,
  Search,
} from 'lucide-react';
import { ProfileScopeNotice } from '../components/ProfileScopeNotice';
import ProfileBadge from '../components/ProfileBadge';
import { getRoadmap, syncRoadmap } from '../lib/helios';
import type { Roadmap, RoadmapEpic, RoadmapStory } from '../lib/helios';
import {
  Badge,
  Button,
  Card,
  ClearableInput,
  EmptyNote,
  ErrorNote,
  PageHeader,
  PONav,
  Select,
  Skeleton,
  Tabs,
} from '../components/ui';
import {
  DONE_STATES,
  PRIORITY_TONE,
  PROFILE_LABEL_PREFIX,
  STORY_STATE,
  priorityLabel,
} from '../lib/po';
import {
  filterStoriesForProfile,
  usePageProfile,
  type PageProfileScope,
} from '../lib/profileScope';
import { useStoryFeatures } from '../lib/storyFeatures';

type RoadmapView = 'overview' | 'board' | 'list';
type StateFilter = 'all' | 'active' | 'in-progress' | 'done';
type PriorityFilter = 'all' | 'urgent' | 'high';

const VIEW_OPTIONS = [
  { value: 'overview', label: 'Overview', icon: Layers3 },
  { value: 'board', label: 'Board', icon: Columns3 },
  { value: 'list', label: 'List', icon: List },
] as const;

const BOARD_COLUMNS = [
  {
    key: 'todo',
    title: STORY_STATE.TODO,
    matches: (story: RoadmapStory) =>
      !isDone(story.state) && story.state !== STORY_STATE.IN_PROGRESS,
  },
  {
    key: 'in-progress',
    title: STORY_STATE.IN_PROGRESS,
    matches: (story: RoadmapStory) => story.state === STORY_STATE.IN_PROGRESS,
  },
  {
    key: 'done',
    title: STORY_STATE.DONE,
    matches: (story: RoadmapStory) => isDone(story.state),
  },
] as const;

export default function RoadmapPage({ embedded = false }: { embedded?: boolean } = {}) {
  const scope = usePageProfile();
  return <RoadmapViewContent key={scope.profile} embedded={embedded} scope={scope} />;
}

function RoadmapViewContent({ embedded, scope }: { embedded: boolean; scope: PageProfileScope }) {
  const { profile } = scope;
  const [rawRoadmap, setRoadmap] = useState<Roadmap | null>(null);
  const [loadingRoadmap, setLoadingRoadmap] = useState(false);
  const [syncingRoadmap, setSyncingRoadmap] = useState(false);
  const [error, setError] = useState(false);
  const [view, setView] = useState<RoadmapView>('overview');
  const [query, setQuery] = useState('');
  const [stateFilter, setStateFilter] = useState<StateFilter>('all');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');
  const [epicFilter, setEpicFilter] = useState('all');
  const [expandedEpics, setExpandedEpics] = useState<Set<string>>(new Set());

  const refreshRoadmap = useCallback(async () => {
    setLoadingRoadmap(true);
    setError(false);
    try {
      setRoadmap(await getRoadmap(profile));
    } catch {
      setError(true);
    } finally {
      setLoadingRoadmap(false);
    }
  }, [profile]);

  useEffect(() => {
    void refreshRoadmap();
  }, [refreshRoadmap]);

  const filterProfile = scope.error ? '' : profile;
  const roadmap = useMemo(() => {
    if (!rawRoadmap) return null;
    return {
      epics: rawRoadmap.epics
        .map((epic) => ({ ...epic, stories: filterStoriesForProfile(epic.stories, filterProfile) }))
        .filter((epic) => epic.stories.length > 0),
      orphans: filterStoriesForProfile(rawRoadmap.orphans, filterProfile),
    };
  }, [rawRoadmap, filterProfile]);

  useEffect(() => {
    if (!roadmap) return;
    const firstEpic = roadmap.epics[0]?.identifier;
    setExpandedEpics(firstEpic ? new Set([firstEpic]) : new Set());
  }, [roadmap]);

  const onSyncRoadmap = async () => {
    setSyncingRoadmap(true);
    setError(false);
    try {
      setRoadmap(await syncRoadmap(profile));
    } catch {
      setError(true);
    } finally {
      setSyncingRoadmap(false);
    }
  };

  const allStories = useMemo(
    () => (roadmap ? [...roadmap.epics.flatMap((epic) => epic.stories), ...roadmap.orphans] : []),
    [roadmap]
  );

  const visibleStories = useMemo(
    () =>
      new Set(
        allStories
          .filter((story) => matchesFilters(story, query, stateFilter, priorityFilter))
          .map((story) => story.identifier)
      ),
    [allStories, priorityFilter, query, stateFilter]
  );

  const filteredEpics =
    roadmap?.epics
      .filter((epic) => epicFilter === 'all' || epic.identifier === epicFilter)
      .map((epic) => ({
        ...epic,
        stories: epic.stories.filter((story) => visibleStories.has(story.identifier)),
      }))
      .filter((epic) => epic.stories.length > 0) ?? [];

  const filteredOrphans =
    epicFilter === 'all'
      ? (roadmap?.orphans.filter((story) => visibleStories.has(story.identifier)) ?? [])
      : [];

  const visibleCount =
    filteredEpics.reduce((sum, epic) => sum + epic.stories.length, 0) + filteredOrphans.length;

  const toggleEpic = (identifier: string) => {
    setExpandedEpics((current) => {
      const next = new Set(current);
      if (next.has(identifier)) next.delete(identifier);
      else next.add(identifier);
      return next;
    });
  };

  const summary = {
    epics: roadmap?.epics.length ?? 0,
    stories: allStories.length,
    active: allStories.filter((story) => story.state === STORY_STATE.IN_PROGRESS).length,
    done: allStories.filter((story) => isDone(story.state)).length,
    urgent: allStories.filter((story) => story.priority === 1 || story.priority === 2).length,
  };

  const syncButton = (
    <Button
      variant="outline"
      size="sm"
      onClick={() => void onSyncRoadmap()}
      disabled={syncingRoadmap}
    >
      <RefreshCw aria-hidden className={`h-3.5 w-3.5 ${syncingRoadmap ? 'animate-spin' : ''}`} />
      {syncingRoadmap ? 'Syncing…' : 'Sync to wiki'}
    </Button>
  );

  return (
    <div className={embedded ? 'w-full min-w-0' : 'mx-auto w-full'}>
      {!embedded && <PONav />}
      {!embedded ? (
        <PageHeader
          title="Roadmap"
          description="Track progress by epic and focus the next product work."
          actions={syncButton}
        />
      ) : (
        <div className="mb-3 flex justify-end">{syncButton}</div>
      )}
      <ProfileScopeNotice
        profile={profile}
        label={scope.label}
        mode={scope.error ? 'fallback' : 'scoped'}
        note={scope.error ?? scope.notice}
      />

      {error && (
        <ErrorNote onRetry={() => void refreshRoadmap()}>
          Could not reach the product-owner backend.
        </ErrorNote>
      )}

      {loadingRoadmap && !roadmap ? (
        <Card className="mt-6">
          <Skeleton rows={7} />
        </Card>
      ) : !roadmap ? (
        <div className="mt-6">
          <EmptyNote>No roadmap yet — click &quot;Sync to wiki&quot; to generate it.</EmptyNote>
        </div>
      ) : allStories.length === 0 ? (
        <EmptyNote>
          {scope.error ? 'No roadmap stories yet.' : `No roadmap stories for ${scope.label} yet.`}
        </EmptyNote>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-5">
            <SummaryCard label="Epics" value={summary.epics} icon={Map} />
            <SummaryCard label="Stories" value={summary.stories} icon={Layers3} />
            <SummaryCard label="In progress" value={summary.active} icon={CircleDot} tone="info" />
            <SummaryCard label="Completed" value={summary.done} icon={List} tone="success" />
            <SummaryCard
              label="High priority"
              value={summary.urgent}
              icon={AlertTriangle}
              tone="warning"
              className="sm:col-span-1"
            />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <div className="min-w-56 flex-1 sm:max-w-sm">
              <div className="relative">
                <Search
                  aria-hidden
                  className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                />
                <ClearableInput
                  value={query}
                  onChange={setQuery}
                  aria-label="Search roadmap"
                  placeholder="Search stories and descriptions"
                  className="py-2 pl-9"
                />
              </div>
            </div>
            <Select
              aria-label="Filter by roadmap status"
              value={stateFilter}
              onChange={(value) => setStateFilter(value as StateFilter)}
              options={[
                { value: 'all', label: 'All statuses' },
                { value: 'active', label: 'Not completed' },
                { value: 'in-progress', label: 'In progress' },
                { value: 'done', label: 'Completed' },
              ]}
            />
            <Select
              aria-label="Filter by roadmap priority"
              value={priorityFilter}
              onChange={(value) => setPriorityFilter(value as PriorityFilter)}
              options={[
                { value: 'all', label: 'All priorities' },
                { value: 'urgent', label: 'Urgent' },
                { value: 'high', label: 'Urgent + high' },
              ]}
            />
            <Select
              aria-label="Filter by epic"
              value={epicFilter}
              onChange={setEpicFilter}
              options={[
                { value: 'all', label: 'All epics' },
                ...roadmap.epics.map((epic) => ({ value: epic.identifier, label: epic.title })),
              ]}
            />
            <span className="ml-auto text-xs text-muted">
              {visibleCount} of {allStories.length} stories
            </span>
          </div>

          <Tabs
            aria-label="Roadmap view"
            options={VIEW_OPTIONS}
            value={view}
            onValueChange={setView}
            className="mt-3"
          />

          {visibleCount === 0 ? (
            <div className="mt-4">
              <EmptyNote>No stories match these filters.</EmptyNote>
            </div>
          ) : view === 'overview' ? (
            <RoadmapOverview
              epics={filteredEpics}
              orphans={filteredOrphans}
              expandedEpics={expandedEpics}
              onToggleEpic={toggleEpic}
            />
          ) : view === 'board' ? (
            <RoadmapBoard epics={filteredEpics} orphans={filteredOrphans} />
          ) : (
            <RoadmapList epics={filteredEpics} orphans={filteredOrphans} />
          )}
        </>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  icon: Icon,
  tone = 'primary',
  className = '',
}: {
  label: string;
  value: number;
  icon: typeof Map;
  tone?: 'primary' | 'info' | 'success' | 'warning';
  className?: string;
}) {
  const tones = {
    primary: 'bg-primary/10 text-primary',
    info: 'bg-accent/10 text-info',
    success: 'bg-success/10 text-success-dark',
    warning: 'bg-warning/10 text-warning',
  };

  return (
    <Card className={`flex items-center gap-3 p-3 ${className}`}>
      <span className={`rounded-lg p-2 ${tones[tone]}`}>
        <Icon aria-hidden className="h-4 w-4" />
      </span>
      <div>
        <p className="text-xl font-bold leading-none text-foreground">{value}</p>
        <p className="mt-1 text-[11px] text-muted">{label}</p>
      </div>
    </Card>
  );
}

function RoadmapOverview({
  epics,
  orphans,
  expandedEpics,
  onToggleEpic,
}: {
  epics: RoadmapEpic[];
  orphans: RoadmapStory[];
  expandedEpics: Set<string>;
  onToggleEpic: (identifier: string) => void;
}) {
  return (
    <div className="mt-4 grid gap-3 lg:grid-cols-2">
      {epics.map((epic) => (
        <EpicCard
          key={epic.identifier}
          epic={epic}
          expanded={expandedEpics.has(epic.identifier)}
          onToggle={() => onToggleEpic(epic.identifier)}
        />
      ))}
      {orphans.length > 0 && (
        <Card className="border-warning bg-warning/5 lg:col-span-2">
          <div className="flex items-center gap-2">
            <AlertTriangle aria-hidden className="h-4 w-4 text-warning" />
            <div>
              <h3 className="text-sm font-semibold text-foreground">Needs an epic</h3>
              <p className="text-xs text-muted">
                {orphans.length} {orphans.length === 1 ? 'story is' : 'stories are'} unparented.
              </p>
            </div>
          </div>
          <div className="mt-3 grid gap-2 md:grid-cols-2">
            {orphans.map((story) => (
              <RoadmapStoryCard key={story.identifier} story={story} />
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

function EpicCard({
  epic,
  expanded,
  onToggle,
}: {
  epic: RoadmapEpic;
  expanded: boolean;
  onToggle: () => void;
}) {
  const done = epic.stories.filter((story) => isDone(story.state)).length;
  const active = epic.stories.filter((story) => story.state === STORY_STATE.IN_PROGRESS).length;
  const progress = epic.stories.length === 0 ? 0 : Math.round((done / epic.stories.length) * 100);
  const highestPriority = Math.min(
    ...epic.stories
      .map((story) => story.priority)
      .filter((priority): priority is number => priority !== null && priority > 0),
    4
  );

  return (
    <Card className="p-0">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex w-full items-start gap-3 rounded-card p-4 text-left hover:bg-surface-muted/40"
      >
        <span className="mt-0.5 rounded-lg bg-primary/10 p-2 text-primary">
          <Map aria-hidden className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                {epic.identifier}
              </p>
              <h3 className="mt-0.5 break-words text-sm font-semibold text-foreground">
                {epic.title}
              </h3>
            </div>
            <Badge tone={PRIORITY_TONE[highestPriority] ?? 'neutral'}>
              {priorityLabel(highestPriority)}
            </Badge>
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px] text-muted">
            <span>
              {done} of {epic.stories.length} complete
              {active > 0 ? ` · ${active} active` : ''}
            </span>
            <span className="font-medium">{progress}%</span>
          </div>
          <div
            role="progressbar"
            aria-label={`${epic.title} completion`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-muted"
          >
            <div
              className="h-full rounded-full bg-primary transition-[width]"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
        {expanded ? (
          <ChevronDown aria-hidden className="mt-1 h-4 w-4 shrink-0 text-muted" />
        ) : (
          <ChevronRight aria-hidden className="mt-1 h-4 w-4 shrink-0 text-muted" />
        )}
      </button>
      {expanded && (
        <div className="space-y-2 border-t border-border p-3">
          {epic.stories.map((story) => (
            <RoadmapStoryCard key={story.identifier} story={story} />
          ))}
        </div>
      )}
    </Card>
  );
}

function RoadmapBoard({ epics, orphans }: { epics: RoadmapEpic[]; orphans: RoadmapStory[] }) {
  const stories = [...epics.flatMap((epic) => epic.stories), ...orphans];

  return (
    <div className="mt-4 grid gap-3 lg:grid-cols-3">
      {BOARD_COLUMNS.map((column) => {
        const columnStories = stories.filter(column.matches);
        return (
          <section
            key={column.key}
            className="rounded-card border border-border bg-surface-muted/20 p-3"
          >
            <h3 className="mb-3 flex items-center justify-between text-sm font-semibold text-foreground">
              {column.title}
              <span className="text-xs font-normal text-muted">{columnStories.length}</span>
            </h3>
            {columnStories.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted">No stories</p>
            ) : (
              <div className="space-y-2">
                {columnStories.map((story) => (
                  <RoadmapStoryCard
                    key={story.identifier}
                    story={story}
                    epic={
                      epics.find((epic) =>
                        epic.stories.some((item) => item.identifier === story.identifier)
                      )?.title
                    }
                  />
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

function RoadmapList({ epics, orphans }: { epics: RoadmapEpic[]; orphans: RoadmapStory[] }) {
  return (
    <div className="mt-4 space-y-4">
      {epics.map((epic) => (
        <section key={epic.identifier}>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
            {epic.title} <span className="font-normal normal-case">({epic.identifier})</span>
          </h3>
          <div className="grid gap-2 md:grid-cols-2">
            {epic.stories.map((story) => (
              <RoadmapStoryCard key={story.identifier} story={story} />
            ))}
          </div>
        </section>
      ))}
      {orphans.length > 0 && (
        <section>
          <h3 className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-warning">
            <AlertTriangle aria-hidden className="h-3.5 w-3.5" />
            Needs an epic
          </h3>
          <div className="grid gap-2 md:grid-cols-2">
            {orphans.map((story) => (
              <RoadmapStoryCard key={story.identifier} story={story} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function RoadmapStoryCard({ story, epic }: { story: RoadmapStory; epic?: string }) {
  const { featureFor } = useStoryFeatures();
  const [expanded, setExpanded] = useState(false);
  const hasDescription = Boolean(story.description?.trim());

  return (
    <article className="rounded border border-border bg-surface p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold text-muted">{story.identifier}</p>
          <h4 className="mt-0.5 break-words text-sm font-medium leading-snug text-foreground">
            {story.title}
          </h4>
          <div className="mt-1 flex flex-wrap items-center gap-1">
            <Badge tone={featureFor(story.identifier) ? 'primary' : 'neutral'} className="text-sm">
              {featureFor(story.identifier) ?? 'Uncategorised'}
            </Badge>
          </div>
          {epic && <p className="mt-1 text-[11px] text-muted">{epic}</p>}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          {story.priority !== null && (
            <Badge tone={PRIORITY_TONE[story.priority] ?? 'neutral'}>
              {priorityLabel(story.priority)}
            </Badge>
          )}
          {story.state && <Badge tone={stateTone(story.state)}>{story.state}</Badge>}
        </div>
      </div>
      {story.labels.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {story.labels.map((label) =>
            label.startsWith(PROFILE_LABEL_PREFIX) ? (
              <ProfileBadge
                key={label}
                profile={label.slice(PROFILE_LABEL_PREFIX.length)}
                prefix="Profile: "
                size="sm"
              />
            ) : (
              <span
                key={label}
                className="rounded bg-surface-muted px-1.5 py-0.5 text-[10px] text-muted"
              >
                {label}
              </span>
            )
          )}
        </div>
      )}
      {hasDescription && expanded && (
        <p className="mt-2 whitespace-pre-wrap break-words border-t border-border pt-2 text-xs leading-relaxed text-muted">
          {story.description}
        </p>
      )}
      {hasDescription && (
        <div className="mt-2">
          <button
            type="button"
            onClick={() => setExpanded((current) => !current)}
            className="text-xs font-medium text-primary hover:underline"
          >
            {expanded ? 'Hide details' : 'Show details'}
          </button>
        </div>
      )}
    </article>
  );
}

function matchesFilters(
  story: RoadmapStory,
  query: string,
  state: StateFilter,
  priority: PriorityFilter
) {
  const searchText =
    `${story.identifier} ${story.title} ${story.description ?? ''} ${story.labels.join(
      ' '
    )}`.toLowerCase();
  if (query.trim() && !searchText.includes(query.trim().toLowerCase())) return false;
  if (state === 'active' && isDone(story.state)) return false;
  if (state === 'in-progress' && story.state !== STORY_STATE.IN_PROGRESS) return false;
  if (state === 'done' && !isDone(story.state)) return false;
  if (priority === 'urgent' && story.priority !== 1) return false;
  if (priority === 'high' && story.priority !== 1 && story.priority !== 2) return false;
  return true;
}

function isDone(state: string | null) {
  return state !== null && DONE_STATES.has(state);
}

function stateTone(state: string): 'success' | 'info' | 'warning' | 'neutral' {
  if (DONE_STATES.has(state)) return 'success';
  if (state === STORY_STATE.IN_PROGRESS) return 'info';
  if (state === STORY_STATE.BLOCKED) return 'warning';
  return 'neutral';
}
