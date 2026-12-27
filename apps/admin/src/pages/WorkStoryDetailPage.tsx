import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { AdminPageShell, Card, Badge, Button } from '../components/ui';
import { Breadcrumb } from '../components/Breadcrumb';
import { ArrowLeft } from 'lucide-react';
import { API_BASE } from '../lib/helios';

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
  const token = localStorage.getItem('access_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export default function WorkStoryDetailPage() {
  const { epicId, storyId } = useParams<{ epicId: string; storyId: string }>();
  const [epic, setEpic] = useState<Issue | null>(null);
  const [story, setStory] = useState<Issue | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      if (!epicId || !storyId) return;

      try {
        const epicResp = await fetch(`${API_BASE}/api/v1/issues/${epicId}`, {
          headers: await apiHeaders(),
        });
        if (!epicResp.ok) throw new Error(`Failed to fetch epic: ${epicResp.status}`);
        const epicData = await epicResp.json();
        setEpic(epicData);

        const storyResp = await fetch(`${API_BASE}/api/v1/issues/${storyId}`, {
          headers: await apiHeaders(),
        });
        if (!storyResp.ok) throw new Error(`Failed to fetch story: ${storyResp.status}`);
        const storyData = await storyResp.json();
        setStory(storyData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch story');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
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
      {loading && <div className="text-center py-12">Loading story...</div>}

      {error && (
        <Card>
          <div className="p-4 text-center text-danger">Error: {error}</div>
        </Card>
      )}

      {!loading && !error && !story && (
        <Card>
          <div className="p-4 text-center text-danger">Story not found</div>
        </Card>
      )}

      {!loading && !error && story && (
        <>
          <div className="mb-6">
            <Link to={`/work/epics/${epicId}`}>
              <Button variant="ghost" size="sm" className="mb-4">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Epic
              </Button>
            </Link>

            <div className="flex items-center gap-2 mt-3">
              <Badge tone={getStateBadgeTone(story.state)}>{story.state}</Badge>
              <Badge tone="info">Priority: {getPriorityLabel(story.priority)}</Badge>
              <span className="text-sm text-muted-foreground">{story.identifier}</span>
            </div>
          </div>

          {story.description && (
            <Card className="mb-6">
              <div className="p-4">
                <h2 className="text-lg font-semibold mb-2">Description</h2>
                <div className="whitespace-pre-wrap break-words text-sm">{story.description}</div>
              </div>
            </Card>
          )}

          {story.acceptance_criteria && (
            <Card className="mb-6">
              <div className="p-4">
                <h2 className="text-lg font-semibold mb-2">Acceptance Criteria</h2>
                <div className="whitespace-pre-wrap break-words text-sm">
                  {story.acceptance_criteria}
                </div>
              </div>
            </Card>
          )}

          <Card>
            <div className="p-4">
              <h2 className="text-lg font-semibold mb-4">Story Details</h2>
              <dl className="space-y-3">
                {story.parent && (
                  <div className="flex gap-2">
                    <dt className="font-medium text-muted-foreground">Parent Epic:</dt>
                    <dd>
                      <Link to={`/work/epics/${epicId}`} className="text-primary hover:underline">
                        {epic?.title || epicId}
                      </Link>
                    </dd>
                  </div>
                )}
                {story.labels && story.labels.length > 0 && (
                  <div className="flex gap-2">
                    <dt className="font-medium text-muted-foreground">Labels:</dt>
                    <dd className="flex flex-wrap gap-2">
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
