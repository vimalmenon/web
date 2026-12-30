import { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { fetchAuthSession } from 'aws-amplify/auth';
import {
  AdminPageShell,
  Badge,
  Button,
  Card,
  ErrorNote,
  LiveRegion,
  Select,
  Skeleton,
  Tabs,
  type TabOption,
} from '../components/ui';
import { useBreadcrumbTrail } from '../context/BreadcrumbContext';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock,
  FileText,
  GitBranch,
  ListChecks,
  Loader2,
} from 'lucide-react';
import { API_BASE, getAuditEntries, type AuditEntry } from '../lib/helios';
import { focusRing } from '../styles/design-tokens';

interface Issue {
  identifier: string;
  title: string;
  description?: string;
  state: string;
  priority: number;
  labels: string[];
  parent?: string;
  acceptance_criteria?: string;
  grooming_started_at?: string | null;
  grooming_completed_at?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  qa_verdict?: string | null;
  qa_findings?: string;
  qa_evidence?: string[];
  qa_reviewer?: string | null;
  qa_reviewed_at?: string | null;
  created_at?: string | null;
}

type EpicDetailTab = 'description' | 'acceptance';
type StorySortField = 'priority' | 'state' | 'title' | 'created_at';
type SortDirection = 'asc' | 'desc';

interface AcceptanceCriterion {
  text: string;
  checked: boolean;
}

function CollapsibleSection({
  title,
  icon: Icon,
  count,
  id,
  children,
}: {
  title: string;
  icon: typeof Calendar;
  count?: number;
  id?: string;
  children: React.ReactNode;
}) {
  return (
    <details open className="group mb-6">
      <Card>
        <summary
          className={`flex min-h-11 cursor-pointer list-none items-center gap-2 rounded text-lg font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${focusRing}`}
        >
          <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span id={id} className="min-w-0 flex-1 break-words">
            {title}
          </span>
          {count !== undefined && (
            <span className="text-base font-normal text-muted-foreground">({count})</span>
          )}
          <ChevronDown
            className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <div className="mt-4">{children}</div>
      </Card>
    </details>
  );
}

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

// Find all descendants of an epic (walks down the parent chain)
function findAllDescendants(epicId: string, allIssues: Issue[]): Issue[] {
  const descendants: Issue[] = [];
  const queue = [epicId];
  const visited = new Set<string>();

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    if (visited.has(currentId)) continue;
    visited.add(currentId);

    // Find all issues whose parent is currentId
    const children = allIssues.filter((issue) => issue.parent === currentId);
    for (const child of children) {
      if (child.identifier !== epicId) {
        descendants.push(child);
        queue.push(child.identifier);
      }
    }
  }

  return descendants;
}

function parseAcceptanceCriteria(raw: string | undefined): AcceptanceCriterion[] {
  if (!raw) return [];
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      let text = line;
      let checked = true;

      const uncheckedMatch = /^[-*•]?\s*\[\s*\]\s*/.exec(text);
      if (uncheckedMatch) {
        checked = false;
        text = text.slice(uncheckedMatch[0].length);
      } else {
        text = text.replace(/^[-*•]\s*\[\s*[xX]\s*\]\s*/, '');
      }

      text = text
        .replace(/^[-*•]\s*/, '')
        .replace(/^\d+[.)]\s*/, '')
        .trim();
      return { text, checked };
    })
    .filter((item) => item.text.length > 0);
}

export default function EpicDetailPage() {
  const { epicId } = useParams<{ epicId: string }>();
  const [epic, setEpic] = useState<Issue | null>(null);
  const [stories, setStories] = useState<Issue[]>([]);
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([]);
  const [activeTab, setActiveTab] = useState<EpicDetailTab>('description');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortField, setSortField] = useState<StorySortField>('priority');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const fetchData = useCallback(async () => {
    if (!epicId) return;

    try {
      // Fetch all issues and filter for the specific epic and its children
      const backlogResp = await fetch(`${API_BASE}/po/backlog?limit=500`, {
        headers: await apiHeaders(),
      });
      if (!backlogResp.ok) throw new Error(`Failed to fetch backlog: ${backlogResp.status}`);
      const backlogData = await backlogResp.json();
      const allIssues = backlogData.items || [];

      // Find the epic
      const epicData = allIssues.find((issue: Issue) => issue.identifier === epicId);
      setEpic(epicData || null);

      // Find all descendant stories (walks down the parent chain)
      const childStories = findAllDescendants(epicId, allIssues);
      setStories(childStories);

      // Fetch audit entries for activity log
      try {
        const entries = await getAuditEntries(epicId, { limit: 50 });
        setAuditEntries(entries);
      } catch {
        // Activity log is optional; fail soft
        setAuditEntries([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch epic');
    } finally {
      setLoading(false);
    }
  }, [epicId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const breadcrumbItems = [
    { label: 'Home', to: '/' },
    { label: 'Work', to: '/work/stories' },
    { label: 'Epics', to: '/work/epics' },
    { label: epic?.title || epicId || 'Epic' },
  ];
  useBreadcrumbTrail(breadcrumbItems);

  const getStateBadgeTone = (state: string) => {
    const tones: Record<string, 'primary' | 'success' | 'warning' | 'danger' | 'info'> = {
      Backlog: 'info',
      Ready: 'warning',
      'In Progress': 'primary',
      'In Review': 'warning',
      Done: 'success',
      Archived: 'info',
    };
    return tones[state] || 'info';
  };

  const getPriorityLabel = (priority: number) => {
    const labels: Record<number, string> = {
      0: 'None',
      1: 'Urgent',
      2: 'High',
      3: 'Medium',
      4: 'Low',
    };
    return labels[priority] || 'Unknown';
  };

  const formatDate = (dateString: string | null | undefined): string => {
    if (!dateString) return '—';
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const calculateDuration = (
    start: string | null | undefined,
    end: string | null | undefined
  ): string => {
    if (!start || !end) return '—';
    const startDate = new Date(start);
    const endDate = new Date(end);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) return '—';
    const diffMs = endDate.getTime() - startDate.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return '< 1 day';
    if (diffDays === 1) return '1 day';
    return `${diffDays} days`;
  };

  const sortedStories = [...stories].sort((a, b) => {
    let comparison = 0;
    switch (sortField) {
      case 'priority':
        comparison = a.priority - b.priority;
        break;
      case 'state':
        comparison = a.state.localeCompare(b.state);
        break;
      case 'title':
        comparison = a.title.localeCompare(b.title);
        break;
      case 'created_at':
        comparison = (a.created_at || '').localeCompare(b.created_at || '');
        break;
    }
    return sortDirection === 'asc' ? comparison : -comparison;
  });

  const tabOptions: TabOption<EpicDetailTab>[] = [];
  if (epic?.description) {
    tabOptions.push({ value: 'description', label: 'Description', icon: FileText });
  }
  if (epic?.acceptance_criteria) {
    tabOptions.push({
      value: 'acceptance',
      label: 'Acceptance Criteria',
      icon: ListChecks,
    });
  }
  const visibleTab = tabOptions.some((option) => option.value === activeTab)
    ? activeTab
    : tabOptions[0]?.value;
  const acceptanceCriteria = parseAcceptanceCriteria(epic?.acceptance_criteria);

  return (
    <AdminPageShell
      title="Epic overview"
      description="Epic details and child stories"
      relatedLinks={[
        { to: '/work/epics', label: 'All Epics' },
        { to: '/work/stories', label: 'Work Stories' },
      ]}
    >
      {loading && (
        <Card
          role="status"
          aria-live="polite"
          aria-atomic="true"
          aria-busy="true"
          aria-label="Loading epic..."
          className="p-4 sm:p-6"
        >
          <div
            data-testid="epic-mobile-loading-spinner"
            className="flex min-h-32 flex-col items-center justify-center gap-3 sm:hidden"
          >
            <Loader2
              aria-hidden="true"
              className="h-8 w-8 animate-spin text-primary motion-reduce:animate-none"
            />
            <p className="text-sm text-muted">Loading epic...</p>
          </div>
          <div className="hidden sm:block">
            <Skeleton rows={3} decorative />
          </div>
          <span className="sr-only">Loading epic...</span>
        </Card>
      )}

      {error && <ErrorNote onRetry={fetchData}>{error}</ErrorNote>}

      {!loading && !error && !epic && (
        <Card role="alert" aria-live="assertive" aria-atomic="true">
          <div className="p-4 text-center text-danger">
            <p className="font-medium">Epic not found</p>
            <p className="mt-1 text-sm">The epic you&apos;re looking for doesn&apos;t exist.</p>
            <Link
              to="/work/epics"
              className="mt-4 inline-block rounded bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90"
            >
              Go Back
            </Link>
          </div>
        </Card>
      )}

      {!loading && !error && epic && (
        <>
          <LiveRegion
            message={`Epic loaded: ${epic.title}. ${stories.length} ${stories.length === 1 ? 'child story' : 'child stories'} found.`}
            politeness="polite"
            data-testid="epic-loaded-announcement"
          />
          {/* Sticky header keeps epic context and navigation accessible while scrolling */}
          <div
            data-testid="epic-sticky-header"
            className="sticky top-14 z-20 -mx-4 mb-4 flex min-h-14 items-center gap-2 border-b border-border bg-surface/95 px-4 py-2 backdrop-blur sm:-mx-6 sm:gap-3 sm:px-6"
          >
            <Link
              to="/work/epics"
              aria-label="Back to Epics"
              className={`inline-flex h-11 min-h-11 w-11 min-w-11 shrink-0 items-center justify-center rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${focusRing}`}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <div className="min-w-0 flex-1">
              <p className="min-w-0 truncate text-sm font-semibold">{epic.title}</p>
              <div className="mt-0.5 flex flex-wrap items-center gap-1 sm:gap-1.5">
                <Badge tone={getStateBadgeTone(epic.state)} className="max-sm:px-1.5">
                  {epic.state}
                </Badge>
                <Badge tone="neutral" className="max-sm:px-1.5">
                  {epic.identifier}
                </Badge>
              </div>
            </div>
          </div>
          {/* Hero Section */}
          <div className="mb-8">
            <Card className="border-primary/20 bg-gradient-to-br from-primary/5 via-surface to-surface">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Epic overview
                  </p>
                  <h2 className="mt-1 break-words text-2xl font-bold tracking-tight sm:text-3xl">
                    {epic.title}
                  </h2>
                  <div className="mt-4 flex flex-wrap items-center gap-1 sm:gap-2">
                    <Badge tone={getStateBadgeTone(epic.state)} className="max-sm:px-1.5">
                      {epic.state}
                    </Badge>
                    <Badge tone="info" className="max-sm:px-1.5">
                      Priority: {getPriorityLabel(epic.priority)}
                    </Badge>
                    <Badge tone="neutral" className="max-sm:px-1.5">
                      {epic.identifier}
                    </Badge>
                  </div>
                  {epic.labels.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1 sm:gap-1.5">
                      {epic.labels.map((label, index) => (
                        <Badge
                          key={label}
                          tone="neutral"
                          className={
                            index >= 2 ? 'hidden max-sm:px-1.5 sm:inline-flex' : 'max-sm:px-1.5'
                          }
                        >
                          {label}
                        </Badge>
                      ))}
                      {epic.labels.length > 2 && (
                        <Badge tone="neutral" className="px-1.5 sm:hidden">
                          +{epic.labels.length - 2}
                        </Badge>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </Card>
          </div>

          {/* Tabbed Description / Acceptance Criteria */}
          {visibleTab && (
            <section className="mb-8" aria-labelledby="epic-details-heading">
              <div className="mb-3 flex items-center gap-2">
                <FileText className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                <h2 id="epic-details-heading" className="text-lg font-semibold">
                  Epic Details
                </h2>
              </div>
              <Tabs
                aria-label="Epic details sections"
                options={tabOptions}
                value={visibleTab}
                onValueChange={setActiveTab}
                grow
                className="mb-3 w-full"
              />
              <Card
                role="tabpanel"
                aria-label={visibleTab === 'description' ? 'Description' : 'Acceptance Criteria'}
              >
                {visibleTab === 'description' && epic.description && (
                  <div className="whitespace-pre-wrap break-words text-sm">{epic.description}</div>
                )}
                {visibleTab === 'acceptance' && epic.acceptance_criteria && (
                  <>
                    {acceptanceCriteria.length > 0 ? (
                      <ul className="space-y-2" aria-label="Acceptance criteria checklist">
                        {acceptanceCriteria.map((item, index) => (
                          <li
                            key={`${item.text}-${index}`}
                            className="flex items-start gap-2 text-sm"
                          >
                            {item.checked ? (
                              <CheckCircle2
                                className="mt-0.5 h-4 w-4 shrink-0 text-success"
                                aria-hidden="true"
                              />
                            ) : (
                              <Circle
                                className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                                aria-hidden="true"
                              />
                            )}
                            <span className="min-w-0 break-words">{item.text}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="whitespace-pre-wrap break-words text-sm">
                        {epic.acceptance_criteria}
                      </div>
                    )}
                  </>
                )}
              </Card>
            </section>
          )}

          {/* Timeline Section */}
          {(epic.grooming_started_at || epic.started_at || epic.completed_at) && (
            <CollapsibleSection title="Timeline" icon={Calendar}>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Grooming Started</p>
                  <p className="text-sm font-medium">{formatDate(epic.grooming_started_at)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Grooming Completed</p>
                  <p className="text-sm font-medium">{formatDate(epic.grooming_completed_at)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Started</p>
                  <p className="text-sm font-medium">{formatDate(epic.started_at)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Completed</p>
                  <p className="text-sm font-medium">{formatDate(epic.completed_at)}</p>
                </div>
              </div>
              {(epic.grooming_started_at || epic.started_at) && epic.completed_at && (
                <div className="mt-4 pt-4 border-t">
                  <p className="text-xs text-muted-foreground mb-1">Total Duration</p>
                  <p className="text-sm font-semibold">
                    {calculateDuration(
                      epic.grooming_started_at || epic.started_at,
                      epic.completed_at
                    )}
                  </p>
                </div>
              )}
            </CollapsibleSection>
          )}

          {/* QA Review Section */}
          {epic.qa_verdict && (
            <CollapsibleSection title="QA Review" icon={CheckCircle2}>
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Verdict</p>
                  <Badge tone={epic.qa_verdict === 'pass' ? 'success' : 'danger'}>
                    {epic.qa_verdict.toUpperCase()}
                  </Badge>
                </div>
                {epic.qa_reviewer && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Reviewer</p>
                    <p className="text-sm">{epic.qa_reviewer}</p>
                  </div>
                )}
                {epic.qa_reviewed_at && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Reviewed At</p>
                    <p className="text-sm">{formatDate(epic.qa_reviewed_at)}</p>
                  </div>
                )}
                {epic.qa_findings && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Findings</p>
                    <p className="text-sm whitespace-pre-wrap break-words">{epic.qa_findings}</p>
                  </div>
                )}
                {epic.qa_evidence && epic.qa_evidence.length > 0 && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Evidence</p>
                    <ul className="space-y-1">
                      {epic.qa_evidence.map((link, idx) => (
                        <li key={idx}>
                          <a
                            href={link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-11 items-center break-words text-sm text-primary hover:underline"
                          >
                            {link}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </CollapsibleSection>
          )}

          <div className="my-8 border-t border-border" aria-hidden="true" />

          {/* Child Stories Section */}
          <Card className="mb-6">
            <div className="p-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <h2
                  className="text-lg font-semibold flex flex-wrap items-center gap-2"
                  id="child-stories-heading"
                >
                  <GitBranch className="h-5 w-5 shrink-0" aria-hidden="true" />
                  Child Stories
                  <span className="ml-2 text-muted-foreground font-normal">({stories.length})</span>
                </h2>
                {stories.length > 0 && (
                  <div className="flex items-center gap-2">
                    <Select
                      label="Sort by"
                      value={sortField}
                      onChange={(value) => setSortField(value as StorySortField)}
                      options={[
                        { value: 'priority', label: 'Priority' },
                        { value: 'state', label: 'State' },
                        { value: 'title', label: 'Title' },
                        { value: 'created_at', label: 'Created' },
                      ]}
                      className="w-full sm:w-40 min-h-11"
                      aria-label="Sort stories by"
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')}
                      className="min-h-11 min-w-11 px-2"
                      aria-label={`Sort ${sortDirection === 'asc' ? 'descending' : 'ascending'}`}
                    >
                      {sortDirection === 'asc' ? '↑' : '↓'}
                    </Button>
                  </div>
                )}
              </div>
              {stories.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p className="font-medium">No child stories yet</p>
                  <p className="mt-1 text-sm">Stories added to this epic will appear here.</p>
                </div>
              ) : (
                <div className="space-y-3" role="list" aria-labelledby="child-stories-heading">
                  {sortedStories.map((story) => (
                    <div key={story.identifier} role="listitem">
                      <Link
                        to={`/work/epics/${epicId}/stories/${story.identifier}`}
                        className={`block min-h-11 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${focusRing}`}
                        aria-label={`${story.title}, ${story.state}, Priority ${getPriorityLabel(story.priority)}`}
                      >
                        <div className="p-4 border rounded-lg hover:bg-surface-muted/50 hover:border-primary/30 hover:shadow-md transition-colors cursor-pointer group">
                          <div className="flex items-start gap-3">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2 mb-2">
                                <h3 className="font-medium break-words group-hover:text-primary transition-colors">
                                  {story.title}
                                </h3>
                                <ChevronRight
                                  className="h-5 w-5 shrink-0 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-colors"
                                  aria-hidden="true"
                                />
                              </div>
                              {story.description && (
                                <p className="text-sm text-muted-foreground line-clamp-2 mb-3 break-words">
                                  {story.description}
                                </p>
                              )}
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge tone={getStateBadgeTone(story.state)}>{story.state}</Badge>
                                <Badge tone="info">
                                  Priority: {getPriorityLabel(story.priority)}
                                </Badge>
                                <span className="text-sm text-muted-foreground break-words">
                                  {story.identifier}
                                </span>
                                {story.qa_verdict && (
                                  <Badge tone={story.qa_verdict === 'pass' ? 'success' : 'danger'}>
                                    QA: {story.qa_verdict}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>

          {/* Activity Log Section */}
          {auditEntries.length > 0 && (
            <CollapsibleSection
              title="Activity Log"
              icon={Clock}
              count={auditEntries.length}
              id="activity-heading"
            >
              <div className="space-y-2" role="list" aria-labelledby="activity-heading">
                {auditEntries.slice(0, 20).map((entry) => (
                  <div
                    key={entry.id}
                    className="p-3 border-l-2 border-border bg-surface/40 rounded-r"
                    role="listitem"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium break-words">
                          {entry.field}: {entry.old_value || '—'} → {entry.new_value || '—'}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          by {entry.actor} • {formatDate(entry.created_at)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
                {auditEntries.length > 20 && (
                  <p className="text-xs text-muted-foreground text-center pt-2">
                    Showing 20 of {auditEntries.length} entries
                  </p>
                )}
              </div>
            </CollapsibleSection>
          )}
        </>
      )}
    </AdminPageShell>
  );
}
