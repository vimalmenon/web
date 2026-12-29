import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { fetchAuthSession } from 'aws-amplify/auth';
import { AdminPageShell, Card, Badge, Button, LiveRegion } from '../components/ui';
import { Breadcrumb } from '../components/Breadcrumb';
import { ArrowLeft } from 'lucide-react';
import { API_BASE } from '../lib/helios';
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

export default function WorkStoryDetailPage() {
  const { epicId, storyId } = useParams<{ epicId: string; storyId: string }>();
  const [epic, setEpic] = useState<Issue | null>(null);
  const [story, setStory] = useState<Issue | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchStory() {
      if (!epicId || !storyId) return;

      try {
        // Fetch all issues and filter for the specific epic and story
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

        // Find the story
        const storyData = allIssues.find((issue: Issue) => issue.identifier === storyId);
        if (!storyData) throw new Error('Story not found');
        setStory(storyData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch story');
      } finally {
        setLoading(false);
      }
    }

    fetchStory();
  }, [epicId, storyId]);

  const breadcrumbItems = [
    { label: 'Epics', href: '/work/epics' },
    { label: epic?.title || epicId || 'Epic', href: `/work/epics/${epicId}` },
    { label: story?.title || storyId || 'Story' },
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

  return (
    <AdminPageShell
      title={story?.title || storyId || 'Story'}
      description="Story details within epic context"
      breadcrumb={<Breadcrumb items={breadcrumbItems} />}
      relatedLinks={[
        { to: `/work/epics/${epicId}`, label: 'Back to Epic' },
        { to: '/work/epics', label: 'All Epics' },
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
          <p className="mt-4">Loading story...</p>
        </div>
      )}

      {error && (
        <Card role="alert" aria-live="assertive" aria-atomic="true">
          <div className="p-4 text-center text-danger">
            <p className="font-medium">Error loading story</p>
            <p className="mt-1 text-sm">{error}</p>
          </div>
        </Card>
      )}

      {!loading && !error && !story && (
        <Card role="alert" aria-live="assertive" aria-atomic="true">
          <div className="p-4 text-center text-danger">
            <p className="font-medium">Story not found</p>
            <p className="mt-1 text-sm">The story you&apos;re looking for doesn&apos;t exist.</p>
          </div>
        </Card>
      )}

      {!loading && !error && story && (
        <>
          <LiveRegion
            message={`Story loaded: ${story.title}. ${story.state}.`}
            politeness="polite"
            data-testid="story-loaded-announcement"
          />
          <div className="mb-6">
            <Link to={`/work/epics/${epicId}`} className={`inline-block ${focusRing} rounded`}>
              <Button variant="ghost" size="sm" className="mb-4 min-h-11">
                <ArrowLeft className="h-4 w-4 mr-2" aria-hidden="true" />
                Back to Epic
              </Button>
            </Link>

            <div className="flex flex-wrap items-center gap-2 mt-3">
              <Badge tone={getStateBadgeTone(story.state)}>{story.state}</Badge>
              <Badge tone="info">Priority: {getPriorityLabel(story.priority)}</Badge>
              <span className="text-sm text-muted-foreground break-words">{story.identifier}</span>
            </div>
          </div>

          {story.description && (
            <Card className="mb-6">
              <div className="p-4">
                <h2 className="text-lg font-semibold mb-2" id="story-description-heading">
                  Description
                </h2>
                <div
                  className="whitespace-pre-wrap break-words text-sm"
                  aria-labelledby="story-description-heading"
                >
                  {story.description}
                </div>
              </div>
            </Card>
          )}

          {story.acceptance_criteria && (
            <Card className="mb-6">
              <div className="p-4">
                <h2 className="text-lg font-semibold mb-2" id="story-ac-heading">
                  Acceptance Criteria
                </h2>
                <div
                  className="whitespace-pre-wrap break-words text-sm"
                  aria-labelledby="story-ac-heading"
                >
                  {story.acceptance_criteria}
                </div>
              </div>
            </Card>
          )}

          <Card>
            <div className="p-4">
              <h2 className="text-lg font-semibold mb-4" id="story-details-heading">
                Story Details
              </h2>
              <dl className="space-y-4" aria-labelledby="story-details-heading">
                {story.parent && (
                  <div className="flex flex-col sm:flex-row sm:gap-2">
                    <dt className="font-medium text-muted-foreground sm:w-1/4">Parent Epic:</dt>
                    <dd className="mt-1 sm:mt-0">
                      <Link
                        to={`/work/epics/${epicId}`}
                        className={`text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${focusRing} rounded`}
                      >
                        {epic?.title || epicId}
                      </Link>
                    </dd>
                  </div>
                )}
                {story.labels && story.labels.length > 0 && (
                  <div className="flex flex-col sm:flex-row sm:gap-2">
                    <dt className="font-medium text-muted-foreground sm:w-1/4">Labels:</dt>
                    <dd className="flex flex-wrap gap-2 mt-1 sm:mt-0">
                      {story.labels.map((label) => (
                        <Badge key={label} tone="info" size="sm">
                          {label}
                        </Badge>
                      ))}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </Card>
        </>
      )}
    </AdminPageShell>
  );
}
