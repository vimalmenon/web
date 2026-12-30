import { ChevronDown, ChevronRight, Filter, Search, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  ClearableInput,
  DateInput,
  EmptyNote,
  ErrorNote,
  LiveRegion,
  MobileFilterSheet,
  PageHeader,
  Select,
  Skeleton,
  StoriesNav,
  StoryRow,
} from '../components/ui';
import { unwrapListResponse } from '../lib/api';
import { isIsoDate } from '../lib/burndownWindow';
import {
  applyFilters,
  EPIC_STATES,
  filterBySearch,
  selectMainEpics,
  type Epic,
  type EpicDatePreset,
} from '../lib/epics';
import { getBacklog } from '../lib/helios';
import type { BacklogItem } from '../lib/helios';
import { STORY_STATE, getStoryStateTone } from '../lib/po';

const linkClass = 'inline-flex min-h-11 items-center text-primary underline';
const DATE_PRESETS = [
  { value: 'all', label: 'All time' },
  { value: 'last7', label: 'Last 7 days' },
  { value: 'last30', label: 'Last 30 days' },
  { value: 'quarter', label: 'This quarter' },
  { value: 'custom', label: 'Custom range' },
] as const;
type EpicBacklogItem = BacklogItem & Epic;

export const SEARCH_DEBOUNCE_MS = 300;

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const needle = query.trim();
  if (!needle) return <>{text}</>;
  const lowerText = text.toLowerCase();
  const lowerNeedle = needle.toLowerCase();
  const parts: ReactNode[] = [];
  let start = 0;
  while (start < text.length) {
    const index = lowerText.indexOf(lowerNeedle, start);
    if (index === -1) {
      parts.push(text.slice(start));
      break;
    }
    if (index > start) parts.push(text.slice(start, index));
    parts.push(
      <mark
        key={`${index}-${text.slice(index, index + needle.length)}`}
        className="rounded bg-warning/30 px-0.5 text-foreground"
      >
        {text.slice(index, index + needle.length)}
      </mark>
    );
    start = index + needle.length;
  }
  return <>{parts}</>;
}

function parseStateParam(value: string | null): string {
  const state = value?.trim().toLowerCase();
  return EPIC_STATES.find((option) => option.toLowerCase() === state) ?? 'all';
}

function parseDatePresetParam(value: string | null): EpicDatePreset {
  const preset = value?.trim().toLowerCase();
  switch (preset) {
    case '7d':
    case 'last-7-days':
    case 'last-7':
      return 'last7';
    case '30d':
    case 'last-30-days':
    case 'last-30':
      return 'last30';
    case 'this-quarter':
      return 'quarter';
    default:
      return DATE_PRESETS.find((option) => option.value === preset)?.value ?? 'all';
  }
}

function parseDateBoundParam(value: string | null): string {
  const bound = value?.trim() ?? '';
  return /^\d{4}-\d{2}-\d{2}$/.test(bound) && isIsoDate(bound) ? bound : '';
}

function storyOrder(a: BacklogItem, b: BacklogItem): number {
  const aPriority = typeof a.priority === 'number' ? a.priority : 99;
  const bPriority = typeof b.priority === 'number' ? b.priority : 99;
  return aPriority - bPriority || a.identifier.localeCompare(b.identifier);
}

export default function Epics() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<EpicBacklogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const filterPanelRef = useRef<HTMLDivElement>(null);
  const isFirstRender = useRef(true);
  const refresh = () => setAttempt((previous) => previous + 1);
  const urlSearchQuery = searchParams.get('q') ?? '';
  const [searchInput, setSearchInput] = useState(urlSearchQuery);
  const [searchPending, setSearchPending] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const lastUrlSearchRef = useRef(urlSearchQuery);
  const stateFilter = parseStateParam(searchParams.get('state'));
  const datePreset = parseDatePresetParam(searchParams.get('date'));
  const dateFrom = parseDateBoundParam(searchParams.get('from'));
  const dateTo = parseDateBoundParam(searchParams.get('to'));
  const activeFilterCount =
    (stateFilter !== 'all' ? 1 : 0) +
    (datePreset !== 'all' ? 1 : 0) +
    (urlSearchQuery.trim() ? 1 : 0);

  // Derive expanded state directly from URL params
  const expandedParam = searchParams.get('expanded');
  const expanded: Record<string, boolean> = {};
  if (expandedParam) {
    for (const id of expandedParam
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean)) {
      expanded[id] = true;
    }
  }

  function updateParams(updates: Record<string, string | undefined>) {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        for (const [key, value] of Object.entries(updates)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        return next;
      },
      { replace: true }
    );
  }

  const onStateChange = (value: string) =>
    updateParams({ state: value === 'all' ? undefined : value });
  const onDatePresetChange = (value: string) =>
    updateParams({
      date: value === 'all' ? undefined : value,
      from: value === 'custom' ? dateFrom || undefined : undefined,
      to: value === 'custom' ? dateTo || undefined : undefined,
    });
  const onFromChange = (value: string) =>
    updateParams({ date: 'custom', from: value || undefined });
  const onToChange = (value: string) => updateParams({ date: 'custom', to: value || undefined });
  const onSearchInputChange = (value: string) => {
    setSearchInput(value);
    if (value === '') {
      lastUrlSearchRef.current = '';
      setSearchPending(false);
      updateParams({ q: undefined });
    }
  };
  const clearFilters = () => {
    lastUrlSearchRef.current = '';
    setSearchInput('');
    setSearchPending(false);
    updateParams({
      state: undefined,
      date: undefined,
      from: undefined,
      to: undefined,
      q: undefined,
    });
  };

  useEffect(() => {
    if (urlSearchQuery !== lastUrlSearchRef.current) {
      lastUrlSearchRef.current = urlSearchQuery;
      setSearchInput(urlSearchQuery);
      setSearchPending(false);
    }
  }, [urlSearchQuery]);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === urlSearchQuery) {
      setSearchPending(false);
      return;
    }
    setSearchPending(true);
    const timer = setTimeout(() => {
      lastUrlSearchRef.current = trimmed;
      setSearchPending(false);
      updateParams({ q: trimmed || undefined });
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput, urlSearchQuery]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (filterPanelRef.current) filterPanelRef.current.inert = !filtersOpen;
  }, [filtersOpen]);

  const clearStateFilter = () => updateParams({ state: undefined });
  const clearDateFilter = () => updateParams({ date: undefined, from: undefined, to: undefined });
  const dateFilterLabel =
    datePreset === 'custom'
      ? `${dateFrom || 'Any'} – ${dateTo || 'Any'}`
      : (DATE_PRESETS.find((option) => option.value === datePreset)?.label ?? datePreset);
  const activeFilterPills: { key: string; label: string; value: string; onRemove: () => void }[] =
    [];
  if (stateFilter !== 'all') {
    activeFilterPills.push({
      key: 'state',
      label: 'State',
      value: stateFilter,
      onRemove: clearStateFilter,
    });
  }
  if (datePreset !== 'all') {
    activeFilterPills.push({
      key: 'date',
      label: 'Date',
      value: dateFilterLabel,
      onRemove: clearDateFilter,
    });
  }
  if (urlSearchQuery.trim()) {
    activeFilterPills.push({
      key: 'q',
      label: 'Search',
      value: urlSearchQuery.trim(),
      onRemove: () => {
        lastUrlSearchRef.current = '';
        setSearchInput('');
        setSearchPending(false);
        updateParams({ q: undefined });
      },
    });
  }

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    updateParams({ expanded: undefined });
  }, [stateFilter, datePreset, dateFrom, dateTo, urlSearchQuery]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    void getBacklog()
      .then((result) => {
        if (!active) return;
        const raw: unknown = result;
        const list = Array.isArray(raw)
          ? (raw as EpicBacklogItem[])
          : unwrapListResponse<EpicBacklogItem>(raw);
        setItems(list);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const parentIds = new Set(
    items.map((item) => item.parent).filter((parent): parent is string => Boolean(parent))
  );
  const mainEpics = selectMainEpics(items)
    .filter((epic) => parentIds.has(epic.identifier))
    .sort((a, b) => a.identifier.localeCompare(b.identifier));
  const presentStates = new Set(mainEpics.map((epic) => epic.state?.trim().toLowerCase()));
  const stateOptions = [
    ...new Set([
      'all',
      STORY_STATE.IN_PROGRESS,
      STORY_STATE.DONE,
      ...EPIC_STATES.filter((state) => presentStates.has(state.toLowerCase())),
      stateFilter,
    ]),
  ].map((value) => ({ value, label: value === 'all' ? 'All' : value }));
  const visibleEpics = filterBySearch(
    applyFilters(mainEpics, {
      state: stateFilter,
      dateRange:
        datePreset === 'custom'
          ? { preset: 'custom', from: dateFrom || null, to: dateTo || null }
          : { preset: datePreset },
    }),
    urlSearchQuery
  );

  const toggle = (identifier: string) => {
    const isOpen = Boolean(expanded[identifier]);
    const nextIds = new Set(
      Object.keys(expanded).filter((id) => expanded[id] && id !== identifier)
    );
    if (!isOpen) nextIds.add(identifier);
    const nextValue = Array.from(nextIds).join(',');
    updateParams({ expanded: nextValue || undefined });
  };

  return (
    <>
      <StoriesNav />
      <PageHeader
        title="Epics & main stories"
        description="Main stories with their sub-stories and completion status."
        actions={
          <Button aria-busy={loading} disabled={loading} onClick={refresh}>
            Refresh
          </Button>
        }
      />
      <section aria-label="Epic filters" className="min-w-0 space-y-3">
        <div className="flex min-w-0 flex-col gap-1 text-sm">
          <label className="font-medium" htmlFor="epic-search-input">
            Search epics
          </label>
          <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
            <ClearableInput
              id="epic-search-input"
              inputRef={searchInputRef}
              value={searchInput}
              onChange={onSearchInputChange}
              placeholder="Search epics by title, description, or ID..."
              aria-label="Search epics"
              aria-keyshortcuts="Meta+K Control+K"
              aria-describedby="epic-search-hint"
              leadingIcon={<Search className="h-4 w-4" aria-hidden="true" />}
              className="w-full sm:max-w-md"
              wrapperClassName="w-full sm:max-w-md"
            />
            <span id="epic-search-hint" className="hidden shrink-0 text-xs text-muted sm:inline">
              <kbd className="rounded border border-border px-1.5 py-0.5 font-mono text-xs">⌘K</kbd>{' '}
              /{' '}
              <kbd className="rounded border border-border px-1.5 py-0.5 font-mono text-xs">
                Ctrl K
              </kbd>{' '}
              to search
            </span>
          </div>
          {searchPending && <p className="text-xs text-muted">Searching...</p>}
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {/* Mobile: Bottom sheet filter */}
          <MobileFilterSheet
            open={mobileFiltersOpen}
            onOpenChange={setMobileFiltersOpen}
            title="Filters"
            trigger={
              <Button
                variant="outline"
                className="min-h-11 md:hidden"
                aria-label={`Filters (${activeFilterCount} active)`}
              >
                <Filter aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span>Filters</span>
                <Badge tone={activeFilterCount > 0 ? 'primary' : 'neutral'} size="sm">
                  {activeFilterCount}
                </Badge>
              </Button>
            }
          >
            <div className="space-y-4 py-2">
              <div className="flex min-w-0 flex-col gap-1 text-sm">
                <span id="epic-state-filter-label-mobile" className="font-medium">
                  State
                </span>
                <Select
                  aria-label="State"
                  className="w-full min-h-11"
                  value={stateFilter}
                  onChange={onStateChange}
                  options={stateOptions}
                />
              </div>
              <div className="flex min-w-0 flex-col gap-1 text-sm">
                <span className="font-medium">Date range</span>
                <Select
                  aria-label="Date range"
                  className="w-full min-h-11"
                  value={datePreset}
                  onChange={onDatePresetChange}
                  options={DATE_PRESETS}
                />
              </div>
              {datePreset === 'custom' && (
                <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
                  <label
                    className="flex min-w-0 flex-col gap-1 text-sm"
                    htmlFor="epic-date-from-mobile"
                  >
                    From
                    <DateInput
                      id="epic-date-from-mobile"
                      value={dateFrom}
                      onChange={(event) => onFromChange(event.target.value)}
                      className="w-full min-h-11"
                    />
                  </label>
                  <label
                    className="flex min-w-0 flex-col gap-1 text-sm"
                    htmlFor="epic-date-to-mobile"
                  >
                    To
                    <DateInput
                      id="epic-date-to-mobile"
                      value={dateTo}
                      onChange={(event) => onToChange(event.target.value)}
                      className="w-full min-h-11"
                    />
                  </label>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <Button
                  onClick={clearFilters}
                  disabled={activeFilterCount === 0}
                  className="min-h-11"
                >
                  Clear filters
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setMobileFiltersOpen(false)}
                  className="min-h-11"
                >
                  Done
                </Button>
              </div>
            </div>
          </MobileFilterSheet>
          {/* Desktop: Inline filter toggle */}
          <Button
            variant="outline"
            className="hidden min-h-11 w-auto md:inline-flex"
            aria-expanded={filtersOpen}
            aria-controls="epic-filter-panel"
            onClick={() => setFiltersOpen((open) => !open)}
          >
            <SlidersHorizontal aria-hidden="true" className="h-4 w-4 shrink-0" />
            Filters
            <Badge tone={activeFilterCount > 0 ? 'primary' : 'neutral'} size="sm">
              {activeFilterCount}
            </Badge>
            <ChevronDown
              aria-hidden="true"
              className={`h-4 w-4 shrink-0 transition-transform ${filtersOpen ? 'rotate-180' : ''}`}
            />
          </Button>
          <span aria-live="polite" aria-atomic="true" className="text-sm text-muted">
            Active filters: {activeFilterCount}
          </span>
        </div>
        {activeFilterPills.length > 0 && (
          <ul aria-label="Active filters" className="flex min-w-0 flex-wrap gap-2">
            {activeFilterPills.map((pill) => (
              <li key={pill.key} className="min-w-0">
                <Button
                  variant="outline"
                  fullWidth={false}
                  aria-label={`Remove ${pill.label}: ${pill.value}`}
                  onClick={pill.onRemove}
                  className="min-h-11 max-w-full min-w-0 rounded-full px-3 text-left font-medium"
                >
                  <span className="min-w-0 break-words wrap-anywhere">
                    {pill.label}: {pill.value}
                  </span>
                  <X aria-hidden="true" className="h-4 w-4 shrink-0" />
                </Button>
              </li>
            ))}
          </ul>
        )}
        {/* Desktop: Inline filter panel */}
        <div className="hidden md:block">
          <div
            ref={filterPanelRef}
            id="epic-filter-panel"
            aria-hidden={!filtersOpen}
            style={{
              display: 'grid',
              gridTemplateRows: filtersOpen ? '1fr' : '0fr',
              opacity: filtersOpen ? 1 : 0,
            }}
            className="overflow-hidden transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none"
          >
            <div className="min-h-0 overflow-hidden">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div className="flex min-w-0 flex-col gap-1 text-sm">
                  <span id="epic-state-filter-label" className="font-medium">
                    State
                  </span>
                  <Select
                    aria-label="State"
                    className="w-full min-h-11"
                    value={stateFilter}
                    onChange={onStateChange}
                    options={stateOptions}
                  />
                </div>
                <div className="flex min-w-0 flex-col gap-1 text-sm">
                  <span className="font-medium">Date range</span>
                  <Select
                    aria-label="Date range"
                    className="w-full min-h-11"
                    value={datePreset}
                    onChange={onDatePresetChange}
                    options={DATE_PRESETS}
                  />
                </div>
                {datePreset === 'custom' && (
                  <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
                    <label className="flex min-w-0 flex-col gap-1 text-sm" htmlFor="epic-date-from">
                      From
                      <DateInput
                        id="epic-date-from"
                        value={dateFrom}
                        onChange={(event) => onFromChange(event.target.value)}
                        className="w-full min-h-11"
                      />
                    </label>
                    <label className="flex min-w-0 flex-col gap-1 text-sm" htmlFor="epic-date-to">
                      To
                      <DateInput
                        id="epic-date-to"
                        value={dateTo}
                        onChange={(event) => onToChange(event.target.value)}
                        className="w-full min-h-11"
                      />
                    </label>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-3">
                {visibleEpics.length > 0 && (
                  <Button
                    onClick={clearFilters}
                    disabled={activeFilterCount === 0}
                    className="min-h-11"
                  >
                    Clear filters
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
      <LiveRegion
        message={
          !loading && !error
            ? `${visibleEpics.length} ${visibleEpics.length === 1 ? 'epic' : 'epics'} found${
                activeFilterCount > 0
                  ? ` with ${activeFilterCount} active ${activeFilterCount === 1 ? 'filter' : 'filters'}`
                  : ''
              }`
            : ''
        }
        politeness="polite"
        data-testid="epics-result-announcement"
      />
      {!loading && !error && (
        <p role="status" aria-live="polite" aria-atomic="true" className="text-sm text-muted">
          Showing {visibleEpics.length} of {mainEpics.length} epics
        </p>
      )}
      {error ? (
        <ErrorNote onRetry={refresh}>Could not load main stories.</ErrorNote>
      ) : loading && mainEpics.length === 0 ? (
        <Skeleton rows={4} />
      ) : mainEpics.length === 0 ? (
        <EmptyNote>
          No main stories with sub-stories yet. Group sub-stories under a main story from Create
          Story or Backlog intake.
        </EmptyNote>
      ) : visibleEpics.length === 0 ? (
        <EmptyNote actions={<Button onClick={clearFilters}>Clear filters</Button>}>
          {urlSearchQuery.trim()
            ? `No epics match "${urlSearchQuery.trim()}".`
            : 'No epics match the current filters.'}
        </EmptyNote>
      ) : (
        <ul className="min-w-0 space-y-3">
          {visibleEpics.map((epic) => {
            // Find all descendants by walking down the parent chain
            const findDescendants = (epicId: string): typeof items => {
              const descendants: typeof items = [];
              const queue = [epicId];
              const visited = new Set<string>();

              while (queue.length > 0) {
                const currentId = queue.shift()!;
                if (visited.has(currentId)) continue;
                visited.add(currentId);

                const children = items.filter((item) => item.parent === currentId);
                for (const child of children) {
                  if (child.identifier !== epicId) {
                    descendants.push(child);
                    queue.push(child.identifier);
                  }
                }
              }

              return descendants;
            };

            const children = findDescendants(epic.identifier)
              .sort(storyOrder);
            const isOpen = Boolean(expanded[epic.identifier]);
            const regionId = `epic-region-${epic.identifier.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
            return (
              <Card as="li" key={epic.identifier} className="min-w-0 space-y-2">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={regionId}
                  onClick={() => toggle(epic.identifier)}
                  className="flex min-h-11 w-full min-w-0 items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 py-2 text-left text-foreground transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span className="min-w-0 flex-1 break-words wrap-anywhere text-left font-semibold">
                    <HighlightMatch text={epic.identifier} query={urlSearchQuery} />:{' '}
                    <HighlightMatch text={epic.title} query={urlSearchQuery} />
                  </span>
                  <span className="flex flex-wrap shrink-0 items-center gap-2">
                    <Badge tone={getStoryStateTone(epic.state) ?? 'neutral'} size="md">
                      {epic.state ?? 'No state'}
                    </Badge>
                    <ChevronRight
                      aria-hidden="true"
                      className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? 'rotate-90' : ''}`}
                    />
                  </span>
                </button>
                {urlSearchQuery.trim() && epic.description && (
                  <p className="text-sm text-muted">
                    <HighlightMatch text={String(epic.description)} query={urlSearchQuery} />
                  </p>
                )}
                <p className="text-sm text-muted">
                  {children.length} sub-{children.length === 1 ? 'story' : 'stories'}
                </p>
                <div
                  id={regionId}
                  style={{
                    display: 'grid',
                    gridTemplateRows: isOpen ? '1fr' : '0fr',
                    opacity: isOpen ? 1 : 0,
                  }}
                  className="overflow-hidden transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none"
                >
                  <div className="min-h-0 overflow-hidden border-t border-border pt-2">
                    <ul className="ml-4 min-w-0 space-y-2 border-l border-border pl-3 sm:ml-6">
                      {children.map((child) => (
                        <li key={child.identifier} className="min-w-0 break-words">
                          <StoryRow
                            identifier={child.identifier}
                            title={child.title}
                            description={child.description}
                            state={child.state}
                            priority={child.priority}
                            labels={child.labels ?? []}
                            createdAt={child.created_at}
                            startedAt={child.started_at}
                            completedAt={child.completed_at}
                            groomingStartedAt={child.grooming_started_at}
                            groomingCompletedAt={child.grooming_completed_at}
                            right={
                              <Link
                                to={`/stories/${encodeURIComponent(child.identifier)}`}
                                className={linkClass}
                              >
                                View
                              </Link>
                            }
                          />
                        </li>
                      ))}
                    </ul>
                    <Link to="/stories/backlog" className={`${linkClass} mt-2`}>
                      Manage in Backlog
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </ul>
      )}
    </>
  );
}
