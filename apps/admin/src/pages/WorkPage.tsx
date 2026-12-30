import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { fetchAuthSession } from 'aws-amplify/auth';
import {
  AdminPageShell,
  Card,
  Badge,
  Button,
  Select,
  ClearableInput,
  ErrorNote,
  LiveRegion,
} from '../components/ui';
import { useBreadcrumbTrail } from '../context/BreadcrumbContext';
import { API_BASE } from '../lib/helios';
import { focusRing } from '../styles/design-tokens';

interface FilterDropdownProps {
  statusFilter: string;
  priorityFilter: string;
  epicFilter: string;
  needsTriageFilter: string;
  statusOptions: { value: string; label: string }[];
  priorityOptions: { value: string; label: string }[];
  epicOptions: { value: string; label: string }[];
  needsTriageOptions: { value: string; label: string }[];
  onStatusChange: (value: string) => void;
  onPriorityChange: (value: string) => void;
  onEpicChange: (value: string) => void;
  onNeedsTriageChange: (value: string) => void;
  showTriageFilter?: boolean;
}

function FilterDropdown({
  statusFilter,
  priorityFilter,
  epicFilter,
  needsTriageFilter,
  statusOptions,
  priorityOptions,
  epicOptions,
  needsTriageOptions,
  onStatusChange,
  onPriorityChange,
  onEpicChange,
  onNeedsTriageChange,
  showTriageFilter = false,
}: FilterDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);

  const activeFilterCount = [
    statusFilter,
    priorityFilter,
    epicFilter,
    showTriageFilter ? needsTriageFilter : '',
  ].filter(Boolean).length;

  const handleClearAll = () => {
    onStatusChange('');
    onPriorityChange('');
    onEpicChange('');
    if (showTriageFilter) {
      onNeedsTriageChange('');
    }
  };

  return (
    <div className="relative">
      <Button
        variant="outline"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 text-sm"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        <svg
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
          />
        </svg>
        <span>Filters</span>
        {activeFilterCount > 0 && (
          <Badge variant="default" className="ml-1 text-xs">
            {activeFilterCount}
          </Badge>
        )}
      </Button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setIsOpen(false);
              }
            }}
            role="dialog"
            aria-label="Close filters"
          />
          <div className="absolute right-0 mt-2 w-72 rounded-md border bg-background shadow-lg z-20">
            <div className="p-3 space-y-3">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">
                  Status
                </label>
                <Select
                  value={statusFilter}
                  onChange={onStatusChange}
                  options={statusOptions}
                  aria-label="Filter by status"
                  className="w-full text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">
                  Priority
                </label>
                <Select
                  value={priorityFilter}
                  onChange={onPriorityChange}
                  options={priorityOptions}
                  aria-label="Filter by priority"
                  className="w-full text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">Epic</label>
                <Select
                  value={epicFilter}
                  onChange={onEpicChange}
                  options={epicOptions}
                  aria-label="Filter by epic"
                  className="w-full text-sm"
                />
              </div>
              {showTriageFilter && (
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    Triage
                  </label>
                  <Select
                    value={needsTriageFilter}
                    onChange={onNeedsTriageChange}
                    options={needsTriageOptions}
                    aria-label="Filter by triage status"
                    className="w-full text-sm"
                  />
                </div>
              )}
              {activeFilterCount > 0 && (
                <Button
                  variant="ghost"
                  onClick={handleClearAll}
                  className="w-full text-xs text-primary hover:underline"
                >
                  Clear all filters
                </Button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

interface Issue {
  identifier: string;
  title: string;
  state: string;
  priority: number;
  labels: string[];
  parent: string | null;
}

interface EpicWithChildren extends Issue {
  children: Issue[];
}

const STORAGE_KEY = 'work-page:collapsed-epics';

async function apiHeaders() {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  try {
    const session = await fetchAuthSession();
    const token = session.tokens?.accessToken?.toString();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  } catch {
    // No token — the backend will reject with 401.
  }
  return headers;
}

const getStateBadgeTone = (
  state: string
): 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral' => {
  const tones: Record<string, 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'> = {
    Backlog: 'info',
    Ready: 'warning',
    'In Progress': 'primary',
    'In Review': 'warning',
    Done: 'success',
    Archived: 'info',
    Blocked: 'danger',
    Grooming: 'neutral',
  };
  return tones[state] || 'info';
};

const getPriorityLabel = (priority: number): string => {
  const labels: Record<number, string> = {
    0: 'None',
    1: 'Urgent',
    2: 'High',
    3: 'Medium',
    4: 'Low',
  };
  return labels[priority] || 'Unknown';
};

const isDoneState = (state: string): boolean => state === 'Done' || state === 'Archived';

// Walk up the parent chain to find the ancestor epic
function findAncestorEpic(
  issueId: string,
  issues: Issue[],
  epicIds: Set<string>
): string | null {
  const issueMap = new Map(issues.map((i) => [i.identifier, i]));
  const visited = new Set<string>();
  let current = issueMap.get(issueId);

  while (current) {
    if (visited.has(current.identifier)) {
      // Cycle detected
      return null;
    }
    visited.add(current.identifier);

    if (epicIds.has(current.identifier)) {
      return current.identifier;
    }

    if (!current.parent) {
      return null;
    }

    current = issueMap.get(current.parent);
  }

  return null;
}

function loadCollapsedSet(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return new Set(parsed as string[]);
  } catch {
    // Ignore corrupt storage.
  }
  return new Set();
}

function saveCollapsedSet(set: Set<string>): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...set]));
  } catch {
    // Ignore quota errors.
  }
}

function computeStatusCounts(children: Issue[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const child of children) {
    const state = child.state || 'Unknown';
    counts[state] = (counts[state] || 0) + 1;
  }
  return counts;
}

function EpicCard({
  epic,
  isExpanded,
  onToggle,
}: {
  epic: EpicWithChildren;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const total = epic.children.length;
  const done = epic.children.filter((c) => isDoneState(c.state)).length;
  const progressPct = total === 0 ? 0 : Math.round((done / total) * 100);
  const statusCounts = computeStatusCounts(epic.children);
  const statusOrder = ['Done', 'In Progress', 'Grooming', 'Blocked'];

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onToggle();
    }
  };

  return (
    <Card className="h-full overflow-hidden" data-testid={`epic-card-${epic.identifier}`}>
      <Button
        variant="ghost"
        onClick={onToggle}
        onKeyDown={handleKeyDown}
        aria-expanded={isExpanded}
        aria-controls={`epic-body-${epic.identifier}`}
        className={`flex w-full items-start gap-2 sm:gap-3 p-2 sm:p-3 text-left transition-colors hover:bg-surface-muted ${focusRing}`}
      >
        <span
          aria-hidden
          className={`mt-0.5 inline-block h-3 w-3 sm:h-4 sm:w-4 shrink-0 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
        >
          ▶
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs sm:text-xs text-muted-foreground break-words">
                {epic.identifier}
              </div>
              <Link
                to={`/work/epics/${epic.identifier}`}
                className="text-sm sm:text-base font-semibold break-words whitespace-pre-wrap hover:underline"
                onClick={(e) => e.stopPropagation()}
              >
                {epic.title}
              </Link>
            </div>
            <div className="shrink-0 text-right">
              <div className="text-xs sm:text-sm font-semibold text-success">
                {done}/{total}
              </div>
            </div>
          </div>
          <div className="mt-1 sm:mt-1.5 flex flex-wrap items-center gap-1 sm:gap-1.5">
            {statusOrder.map((status) => {
              const count = statusCounts[status];
              if (!count) return null;
              return (
                <Badge key={status} tone={getStateBadgeTone(status)} size="sm">
                  <span className="hidden sm:inline">{status} </span>
                  {count}
                </Badge>
              );
            })}
            {Object.entries(statusCounts)
              .filter(([status]) => !statusOrder.includes(status))
              .map(([status, count]) => (
                <Badge key={status} tone={getStateBadgeTone(status)} size="sm">
                  <span className="hidden sm:inline">{status} </span>
                  {count}
                </Badge>
              ))}
          </div>
          <div className="mt-1.5 sm:mt-2">
            <div
              className="h-1.5 sm:h-2 w-full overflow-hidden rounded-full bg-surface-muted"
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${epic.title} progress`}
            >
              <div
                className="h-full bg-success transition-[width] duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="mt-0.5 text-xs text-muted-foreground">{progressPct}% complete</div>
          </div>
        </div>
      </Button>
      {isExpanded && (
        <div
          id={`epic-body-${epic.identifier}`}
          className="border-t border-border px-2 sm:px-3 py-1.5 sm:py-2"
          role="region"
          aria-label={`${epic.title} child stories`}
        >
          {epic.children.length === 0 ? (
            <p className="text-xs sm:text-sm text-muted-foreground">No child stories</p>
          ) : (
            <ul className="space-y-0.5 sm:space-y-1" role="list">
              {epic.children.map((child) => (
                <li
                  key={child.identifier}
                  className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm"
                >
                  <Link
                    to={`/work/stories/${child.identifier}`}
                    className={`min-w-0 flex-1 truncate text-foreground hover:underline ${focusRing}`}
                    aria-label={`${child.identifier} ${child.title}, ${child.state}`}
                  >
                    <span className="font-medium text-muted-foreground">{child.identifier}</span>{' '}
                    <span className="break-words">{child.title}</span>
                  </Link>
                  <Badge tone={getStateBadgeTone(child.state)} size="sm" className="shrink-0">
                    <span className="hidden sm:inline">{child.state}</span>
                    <span className="sm:hidden">{child.state.charAt(0)}</span>
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Card>
  );
}

export default function WorkPage() {
  const [allIssues, setAllIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [collapsedEpics, setCollapsedEpics] = useState<Set<string>>(() => loadCollapsedSet());
  const [searchParams, setSearchParams] = useSearchParams();

  // Read filter state from URL
  const statusFilter = searchParams.get('status') || '';
  const priorityFilter = searchParams.get('priority') || '';
  const epicFilter = searchParams.get('epic') || '';
  const needsTriageFilter = searchParams.get('needsTriage') || '';
  const searchQuery = searchParams.get('q') || '';

  const updateFilter = useCallback(
    (key: string, value: string) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (value) {
          next.set(key, value);
        } else {
          next.delete(key);
        }
        return next;
      });
    },
    [setSearchParams]
  );

  const fetchIssues = useCallback(async () => {
    try {
      const resp = await fetch(`${API_BASE}/po/backlog?limit=500`, {
        headers: await apiHeaders(),
      });
      if (!resp.ok) throw new Error(`Failed to fetch issues: ${resp.status}`);
      const data = await resp.json();
      const issues: Issue[] = data.items || [];
      setAllIssues(issues);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch epics');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchIssues();
  }, [fetchIssues]);

  const toggleEpic = useCallback((identifier: string) => {
    setCollapsedEpics((prev) => {
      const next = new Set(prev);
      if (next.has(identifier)) {
        next.delete(identifier);
      } else {
        next.add(identifier);
      }
      saveCollapsedSet(next);
      return next;
    });
  }, []);

  // Build epics with children
  const epicsWithChildren = useMemo<EpicWithChildren[]>(() => {
    const epicMap = new Map<string, EpicWithChildren>();
    const epicIds = new Set<string>();

    // First pass: identify all epics (issues with 'epic' label and no parent)
    for (const issue of allIssues) {
      if (issue.labels?.includes('epic') && !issue.parent) {
        epicIds.add(issue.identifier);
        epicMap.set(issue.identifier, { ...issue, children: [] });
      }
    }

    // Second pass: assign each non-epic issue to its ancestor epic
    for (const issue of allIssues) {
      if (epicIds.has(issue.identifier)) continue; // Skip epics themselves
      
      const ancestorEpicId = findAncestorEpic(issue.identifier, allIssues, epicIds);
      if (ancestorEpicId && epicMap.has(ancestorEpicId)) {
        epicMap.get(ancestorEpicId)!.children.push(issue);
      }
    }

    return Array.from(epicMap.values()).sort((a, b) => a.identifier.localeCompare(b.identifier));
  }, [allIssues]);

  // Orphaned stories (no ancestor epic)
  const orphanedStories = useMemo<Issue[]>(() => {
    const epicIds = new Set<string>(
      allIssues.filter((i) => i.labels?.includes('epic') && !i.parent).map((i) => i.identifier)
    );
    return allIssues.filter((i) => {
      if (epicIds.has(i.identifier)) return false; // Skip epics
      const ancestorEpicId = findAncestorEpic(i.identifier, allIssues, epicIds);
      return ancestorEpicId === null; // No ancestor epic found
    });
  }, [allIssues]);

  // Unique values for filters
  const allStatuses = useMemo(() => {
    const set = new Set<string>();
    for (const issue of allIssues) {
      if (issue.state) set.add(issue.state);
    }
    return [...set].sort();
  }, [allIssues]);

  const allPriorities = useMemo(() => {
    const set = new Set<number>();
    for (const issue of allIssues) {
      if (issue.priority != null) set.add(issue.priority);
    }
    return [...set].sort();
  }, [allIssues]);

  // Filter function
  const matchesFilters = useCallback(
    (issue: Issue, epicId: string | null) => {
      if (statusFilter && issue.state !== statusFilter) return false;
      if (priorityFilter && String(issue.priority) !== priorityFilter) return false;
      if (epicFilter && epicId !== epicFilter) return false;
      if (needsTriageFilter === 'true' && issue.priority !== 0 && issue.priority != null)
        return false;
      if (needsTriageFilter === 'true' && !issue.labels?.includes('needs-triage')) return false;

      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const numMatch = q.match(/^(\d+)$/);
        const matchesId = numMatch
          ? issue.identifier.toLowerCase().includes(q) ||
            issue.identifier.toLowerCase().endsWith(numMatch[1])
          : issue.identifier.toLowerCase().includes(q);
        const matchesTitle = issue.title.toLowerCase().includes(q);
        if (!matchesId && !matchesTitle) return false;
      }
      return true;
    },
    [statusFilter, priorityFilter, epicFilter, needsTriageFilter, searchQuery]
  );

  // Apply filters to epics
  const filteredEpics = useMemo(
    () =>
      epicsWithChildren
        .map((epic) => {
          const filteredChildren = epic.children.filter((c) => matchesFilters(c, epic.identifier));
          const epicMatches = matchesFilters(epic, epic.identifier);
          if (epicMatches && filteredChildren.length === 0 && epic.children.length > 0) {
            // Epic matches but no children do - show epic with all children
            return { ...epic };
          }
          if (filteredChildren.length > 0 || epicMatches) {
            return { ...epic, children: filteredChildren };
          }
          return null;
        })
        .filter((e): e is EpicWithChildren => e !== null),
    [epicsWithChildren, matchesFilters]
  );

  const filteredOrphans = useMemo(
    () => orphanedStories.filter((s) => matchesFilters(s, null)),
    [orphanedStories, matchesFilters]
  );

  const breadcrumbItems = [{ label: 'Epics' }];
  useBreadcrumbTrail(breadcrumbItems);

  const hasActiveFilters =
    statusFilter || priorityFilter || epicFilter || needsTriageFilter || searchQuery;

  const epicOptions = useMemo(
    () => [
      { value: '', label: 'All epics' },
      ...epicsWithChildren.map((e) => ({
        value: e.identifier,
        label: `${e.identifier} — ${e.title}`,
      })),
    ],
    [epicsWithChildren]
  );

  const statusOptions = useMemo(
    () => [
      { value: '', label: 'All statuses' },
      ...allStatuses.map((s) => ({ value: s, label: s })),
    ],
    [allStatuses]
  );

  const priorityOptions = useMemo(
    () => [
      { value: '', label: 'All priorities' },
      ...allPriorities.map((p) => ({ value: String(p), label: getPriorityLabel(p) })),
    ],
    [allPriorities]
  );

  const needsTriageOptions = [
    { value: '', label: 'All' },
    { value: 'true', label: 'Needs triage' },
  ];

  return (
    <AdminPageShell
      title="Epics"
      description="View and manage epics and their child stories"
      relatedLinks={[
        { to: '/work/stories', label: 'Work Stories' },
        { to: '/stories/backlog', label: 'Backlog' },
      ]}
    >
      {loading && (
        <div
          className="text-center py-12 text-muted-foreground"
          role="status"
          aria-live="polite"
          aria-atomic="true"
          aria-busy="true"
        >
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="mt-4">Loading epics...</p>
        </div>
      )}

      {error && <ErrorNote onRetry={fetchIssues}>{error}</ErrorNote>}

      {!loading && !error && (
        <>
          <LiveRegion
            message={`Epics loaded. ${filteredEpics.length} ${
              filteredEpics.length === 1 ? 'epic' : 'epics'
            } and ${filteredOrphans.length} orphaned ${
              filteredOrphans.length === 1 ? 'story' : 'stories'
            } found.`}
            politeness="polite"
            data-testid="work-epics-announcement"
          />
          {/* COM-18: Filter bar - optimized for mobile */}
          <Card className="mb-4 sm:mb-6">
            <div className="p-3 sm:p-4">
              {/* Mobile: Compact search + filter dropdown */}
              <div className="flex flex-col gap-2 sm:hidden">
                <ClearableInput
                  value={searchQuery}
                  onChange={(v) => updateFilter('q', v)}
                  placeholder="Search epics/stories..."
                  aria-label="Search epics and stories"
                  className="text-sm"
                />
                <div className="flex items-center justify-between gap-2">
                  <FilterDropdown
                    statusFilter={statusFilter}
                    priorityFilter={priorityFilter}
                    epicFilter={epicFilter}
                    needsTriageFilter={needsTriageFilter}
                    statusOptions={statusOptions}
                    priorityOptions={priorityOptions}
                    epicOptions={epicOptions}
                    needsTriageOptions={needsTriageOptions}
                    onStatusChange={(v) => updateFilter('status', v)}
                    onPriorityChange={(v) => updateFilter('priority', v)}
                    onEpicChange={(v) => updateFilter('epic', v)}
                    onNeedsTriageChange={(v) => updateFilter('needsTriage', v)}
                  />
                  {hasActiveFilters && (
                    <Button
                      variant="ghost"
                      onClick={() => setSearchParams(new URLSearchParams())}
                      className="text-xs text-primary hover:underline"
                    >
                      Clear all
                    </Button>
                  )}
                </div>
              </div>

              {/* Desktop: Full filter row with unified dropdown */}
              <div className="hidden sm:flex flex-row flex-wrap gap-3 items-end">
                <div className="min-w-0 flex-1 sm:min-w-48">
                  <ClearableInput
                    value={searchQuery}
                    onChange={(v) => updateFilter('q', v)}
                    placeholder="e.g. COM-855 or 855"
                    aria-label="Search epics and stories"
                  />
                </div>
                <FilterDropdown
                  statusFilter={statusFilter}
                  priorityFilter={priorityFilter}
                  epicFilter={epicFilter}
                  needsTriageFilter={needsTriageFilter}
                  statusOptions={statusOptions}
                  priorityOptions={priorityOptions}
                  epicOptions={epicOptions}
                  needsTriageOptions={needsTriageOptions}
                  onStatusChange={(v) => updateFilter('status', v)}
                  onPriorityChange={(v) => updateFilter('priority', v)}
                  onEpicChange={(v) => updateFilter('epic', v)}
                  onNeedsTriageChange={(v) => updateFilter('needsTriage', v)}
                  showTriageFilter
                />
              </div>
              {hasActiveFilters && (
                <div className="mt-2 sm:mt-3 flex items-center gap-2">
                  <Button
                    variant="ghost"
                    onClick={() => setSearchParams(new URLSearchParams())}
                    className={`text-xs sm:text-sm text-primary hover:underline ${focusRing}`}
                  >
                    Clear all filters
                  </Button>
                  <span
                    className="text-xs sm:text-sm text-muted-foreground"
                    aria-live="polite"
                    aria-atomic="true"
                  >
                    {filteredEpics.length} epics, {filteredOrphans.length} orphaned
                  </span>
                </div>
              )}
            </div>
          </Card>

          {!hasActiveFilters && epicsWithChildren.length === 0 && orphanedStories.length === 0 && (
            <Card>
              <div className="p-8 text-center text-muted-foreground">
                <p className="font-medium">No epics found</p>
                <p className="mt-2 text-sm">Create an epic to get started tracking your work.</p>
              </div>
            </Card>
          )}

          {(filteredEpics.length > 0 || filteredOrphans.length > 0) && (
            <div
              className="grid gap-3 sm:gap-4 grid-cols-1 lg:grid-cols-2"
              role="list"
              aria-label="Epics list"
            >
              {/* COM-15, COM-16, COM-17: Epic cards */}
              {filteredEpics.map((epic) => (
                <div key={epic.identifier} role="listitem">
                  <EpicCard
                    epic={epic}
                    isExpanded={!collapsedEpics.has(epic.identifier)}
                    onToggle={() => toggleEpic(epic.identifier)}
                  />
                </div>
              ))}

              {/* COM-17: No epic bucket */}
              {filteredOrphans.length > 0 && (
                <div role="listitem" className="lg:col-span-2">
                  <Card data-testid="no-epic-card">
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs text-muted-foreground">Unassigned</div>
                          <h2 className="text-base font-semibold break-words whitespace-pre-wrap">
                            No epic
                          </h2>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="text-sm font-semibold text-muted-foreground">
                            {filteredOrphans.length}{' '}
                            {filteredOrphans.length === 1 ? 'story' : 'stories'}
                          </div>
                        </div>
                      </div>
                      <div className="mt-3">
                        <ul className="space-y-1.5" role="list">
                          {filteredOrphans.map((child) => (
                            <li key={child.identifier} className="flex items-center gap-2 text-sm">
                              <Link
                                to={`/work/stories/${child.identifier}`}
                                className={`min-w-0 flex-1 truncate text-foreground hover:underline ${focusRing}`}
                                aria-label={`${child.identifier} ${child.title}, ${child.state}`}
                              >
                                <span className="font-medium text-muted-foreground">
                                  {child.identifier}
                                </span>{' '}
                                <span className="break-words">{child.title}</span>
                              </Link>
                              <Badge
                                tone={getStateBadgeTone(child.state)}
                                size="sm"
                                className="shrink-0"
                              >
                                {child.state}
                              </Badge>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </Card>
                </div>
              )}
            </div>
          )}

          {hasActiveFilters && filteredEpics.length === 0 && filteredOrphans.length === 0 && (
            <Card>
              <div className="p-8 text-center text-muted-foreground">
                <p className="font-medium">No results match your filters</p>
                <p className="mt-2 text-sm">Try adjusting your search or filter criteria.</p>
              </div>
            </Card>
          )}
        </>
      )}
    </AdminPageShell>
  );
}
