import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminPageShell, Card, Badge } from '../components/ui';
import { Breadcrumb } from '../components/Breadcrumb';
import { API_BASE } from '../lib/helios';

interface Epic {
  identifier: string;
  title: string;
  state: string;
  priority: number;
  labels: string[];
}

async function apiHeaders() {
  const token = localStorage.getItem('access_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export default function WorkPage() {
  const [epics, setEpics] = useState<Epic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchEpics() {
      try {
        const resp = await fetch(`${API_BASE}/api/v1/issues?limit=100`, { headers: await apiHeaders() });
        if (!resp.ok) throw new Error(`Failed to fetch issues: ${resp.status}`);
        const data = await resp.json();
        const issues = data.items || [];

        const epicList = issues.filter((issue: Epic) => issue.labels?.includes('epic'));

        setEpics(epicList);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch epics');
      } finally {
        setLoading(false);
      }
    }

    fetchEpics();
  }, []);

  const breadcrumbItems = [{ label: 'Epics' }];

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
      title="Epics"
      description="View and manage epics and their child stories"
      breadcrumb={<Breadcrumb items={breadcrumbItems} />}
      relatedLinks={[
        { to: '/work/stories', label: 'Work Stories' },
        { to: '/stories/backlog', label: 'Backlog' },
      ]}
    >
      {loading && <div className="text-center py-12">Loading epics...</div>}

      {error && (
        <Card>
          <div className="p-4 text-center text-danger">Error: {error}</div>
        </Card>
      )}

      {!loading && !error && epics.length === 0 && (
        <Card>
          <div className="p-4 text-center text-muted-foreground">
            No epics found. Create an epic to get started.
          </div>
        </Card>
      )}

      {!loading && !error && epics.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {epics.map((epic) => (
            <Link key={epic.identifier} to={`/work/epics/${epic.identifier}`}>
              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <div className="p-4">
                  <h2 className="text-lg font-semibold">{epic.title}</h2>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge tone={getStateBadgeTone(epic.state)}>{epic.state}</Badge>
                    <Badge tone="info">Priority: {getPriorityLabel(epic.priority)}</Badge>
                  </div>
                  <div className="text-sm text-muted-foreground mt-3">{epic.identifier}</div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </AdminPageShell>
  );
}
