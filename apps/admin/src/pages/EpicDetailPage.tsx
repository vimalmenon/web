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

export default function EpicDetailPage() {
  const { epicId } = useParams<{ epicId: string }>();
  const [epic, setEpic] = useState<Issue | null>(null);
  const [stories, setStories] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      if (!epicId) return;

      try {
        const epicResp = await fetch(`${API_BASE}/api/v1/issues/${epicId}`, {
          headers: await apiHeaders(),
        });
        if (!epicResp.ok) throw new Error(`Failed to fetch epic: ${epicResp.status}`);
        const epicData = await epicResp.json();
        setEpic(epicData);

        const issuesResp = await fetch(`${API_BASE}/api/v1/issues?limit=100`, { headers: await apiHeaders() });
        if (!issuesResp.ok) throw new Error(`Failed to fetch issues: ${issuesResp.status}`);
        const issuesData = await issuesResp.json();
        const allIssues = issuesData.items || [];
        const childStories = allIssues.filter(
          (issue: Issue) => issue.parent === epicId && !issue.labels?.includes('epic')
        );

        setStories(childStories);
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
      {loading && <div className="text-center py-12">Loading epic...</div>}

      {error && (
        <Card>
          <div className="p-4 text-center text-danger">Error: {error}</div>
        </Card>
      )}

      {!loading && !error && !epic && (
        <Card>
          <div className="p-4 text-center text-danger">Epic not found</div>
        </Card>
      )}

      {!loading && !error && epic && (
        <>
          <div className="mb-6">
            <Link to="/work/epics">
              <Button variant="ghost" size="sm" className="mb-4">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Epics
              </Button>
            </Link>

            <div className="flex items-center gap-2 mt-3">
              <Badge tone={getStateBadgeTone(epic.state)}>{epic.state}</Badge>
              <Badge tone="info">Priority: {getPriorityLabel(epic.priority)}</Badge>
              <span className="text-sm text-muted-foreground">{epic.identifier}</span>
            </div>
          </div>

          {epic.description && (
            <Card className="mb-6">
              <div className="p-4">
                <h2 className="text-lg font-semibold mb-2">Description</h2>
                <div className="whitespace-pre-wrap break-words text-sm">{epic.description}</div>
              </div>
            </Card>
          )}

          {epic.acceptance_criteria && (
            <Card className="mb-6">
              <div className="p-4">
                <h2 className="text-lg font-semibold mb-2">Acceptance Criteria</h2>
                <div className="whitespace-pre-wrap break-words text-sm">
                  {epic.acceptance_criteria}
                </div>
              </div>
            </Card>
          )}

          <Card>
            <div className="p-4">
              <h2 className="text-lg font-semibold mb-4">Child Stories ({stories.length})</h2>
              {stories.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">No child stories yet</div>
              ) : (
                <div className="space-y-3">
                  {stories.map((story) => (
                    <Link
                      key={story.identifier}
                      to={`/work/epics/${epicId}/stories/${story.identifier}`}
                    >
                      <div className="p-4 border rounded-lg hover:shadow-md transition-shadow cursor-pointer">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h3 className="font-medium">{story.title}</h3>
                            <div className="flex items-center gap-2 mt-2">
                              <Badge tone={getStateBadgeTone(story.state)}>{story.state}</Badge>
                              <Badge tone="info">
                                Priority: {getPriorityLabel(story.priority)}
                              </Badge>
                              <span className="text-sm text-muted-foreground">
                                {story.identifier}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </>
      )}
    </AdminPageShell>
  );
}
