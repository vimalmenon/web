import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { fetchAuthSession } from 'aws-amplify/auth';
import { AdminPageShell, Card, Badge, Button } from '../components/ui';
import { Breadcrumb } from '../components/Breadcrumb';
import { ArrowLeft, Calendar, CheckCircle2, Clock } from 'lucide-react';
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

export default function EpicDetailPage() {
  const { epicId } = useParams<{ epicId: string }>();
  const [epic, setEpic] = useState<Issue | null>(null);
  const [stories, setStories] = useState<Issue[]>([]);
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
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
        if (!epicData) throw new Error('Epic not found');
        setEpic(epicData);

        // Find child stories
        const childStories = allIssues.filter((issue: Issue) => issue.parent === epicId);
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
    }

    fetchData();
  }, [epicId]);

  const breadcrumbItems = [
    { label: 'Epics', href: '/work/epics' },
    { label: epic?.title || epicId || 'Epic' },
  ];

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

  return (
    <AdminPageShell
      title={epic?.title || epicId || 'Epic'}
      description="Epic details and child stories"
      breadcrumb={<Breadcrumb items={breadcrumbItems} />}
      relatedLinks={[
        { to: '/work/epics', label: 'All Epics' },
        { to: '/work/stories', label: 'Work Stories' },
      ]}
    >
      {loading && (
        <div
          className="text-center py-12 text-muted-foreground"
          role="status"
          aria-live="polite"
          aria-busy="true"
        >
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="mt-4">Loading epic...</p>
        </div>
      )}

      {error && (
        <Card role="alert" aria-live="assertive">
          <div className="p-4 text-center text-danger">
            <p className="font-medium">Error loading epic</p>
            <p className="mt-1 text-sm">{error}</p>
          </div>
        </Card>
      )}

      {!loading && !error && !epic && (
        <Card role="alert">
          <div className="p-4 text-center text-danger">
            <p className="font-medium">Epic not found</p>
            <p className="mt-1 text-sm">The epic you&apos;re looking for doesn&apos;t exist.</p>
          </div>
        </Card>
      )}

      {!loading && !error && epic && (
        <>
          <div className="mb-6">
            <Link to="/work/epics" className={`inline-block ${focusRing} rounded`}>
              <Button variant="ghost" size="sm" className="mb-4 min-h-11">
                <ArrowLeft className="h-4 w-4 mr-2" aria-hidden="true" />
                Back to Epics
              </Button>
            </Link>

            <div className="flex flex-wrap items-center gap-2 mt-3">
              <Badge tone={getStateBadgeTone(epic.state)}>{epic.state}</Badge>
              <Badge tone="info">Priority: {getPriorityLabel(epic.priority)}</Badge>
              <span className="text-sm text-muted-foreground break-words">{epic.identifier}</span>
            </div>

            {epic.labels.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {epic.labels.map((label) => (
                  <Badge key={label} tone="neutral">
                    {label}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {epic.description && (
            <Card className="mb-6">
              <div className="p-4">
                <h2 className="text-lg font-semibold mb-2" id="epic-description-heading">
                  Description
                </h2>
                <div
                  className="whitespace-pre-wrap break-words text-sm"
                  aria-labelledby="epic-description-heading"
                >
                  {epic.description}
                </div>
              </div>
            </Card>
          )}

          {epic.acceptance_criteria && (
            <Card className="mb-6">
              <div className="p-4">
                <h2 className="text-lg font-semibold mb-2" id="epic-ac-heading">
                  Acceptance Criteria
                </h2>
                <div
                  className="whitespace-pre-wrap break-words text-sm"
                  aria-labelledby="epic-ac-heading"
                >
                  {epic.acceptance_criteria}
                </div>
              </div>
            </Card>
          )}

          {/* Timeline Section */}
          {(epic.grooming_started_at || epic.started_at || epic.completed_at) && (
            <Card className="mb-6">
              <div className="p-4">
                <h2
                  className="text-lg font-semibold mb-4 flex items-center gap-2"
                  id="timeline-heading"
                >
                  <Calendar className="h-5 w-5" aria-hidden="true" />
                  Timeline
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
              </div>
            </Card>
          )}

          {/* QA Review Section */}
          {epic.qa_verdict && (
            <Card className="mb-6">
              <div className="p-4">
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2" id="qa-heading">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  QA Review
                </h2>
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
                              className="text-sm text-primary hover:underline break-words"
                            >
                              {link}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          )}

          <Card>
            <div className="p-4">
              <h2 className="text-lg font-semibold mb-4" id="child-stories-heading">
                Child Stories
                <span className="ml-2 text-muted-foreground font-normal">({stories.length})</span>
              </h2>
              {stories.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p className="font-medium">No child stories yet</p>
                  <p className="mt-1 text-sm">Stories added to this epic will appear here.</p>
                </div>
              ) : (
                <div className="space-y-3" role="list" aria-labelledby="child-stories-heading">
                  {stories.map((story) => (
                    <div key={story.identifier} role="listitem">
                      <Link
                        to={`/work/epics/${epicId}/stories/${story.identifier}`}
                        className={`block min-h-11 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${focusRing}`}
                        aria-label={`${story.title}, ${story.state}, Priority ${getPriorityLabel(story.priority)}`}
                      >
                        <div className="p-4 border rounded-lg hover:shadow-md transition-shadow cursor-pointer">
                          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <h3 className="font-medium break-words">{story.title}</h3>
                              <div className="flex flex-wrap items-center gap-2 mt-2">
                                <Badge tone={getStateBadgeTone(story.state)}>{story.state}</Badge>
                                <Badge tone="info">
                                  Priority: {getPriorityLabel(story.priority)}
                                </Badge>
                                <span className="text-sm text-muted-foreground break-words">
                                  {story.identifier}
                                </span>
                              </div>
                              {story.qa_verdict && (
                                <div className="mt-2">
                                  <Badge tone={story.qa_verdict === 'pass' ? 'success' : 'danger'}>
                                    QA: {story.qa_verdict}
                                  </Badge>
                                </div>
                              )}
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
            <Card>
              <div className="p-4">
                <h2
                  className="text-lg font-semibold mb-4 flex items-center gap-2"
                  id="activity-heading"
                >
                  <Clock className="h-5 w-5" aria-hidden="true" />
                  Activity Log
                  <span className="ml-2 text-muted-foreground font-normal">
                    ({auditEntries.length})
                  </span>
                </h2>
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
              </div>
            </Card>
          )}
        </>
      )}
    </AdminPageShell>
  );
}
