import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchAuthSession } from 'aws-amplify/auth';
import { AdminPageShell, Card, Badge } from '../components/ui';
import { Breadcrumb } from '../components/Breadcrumb';
import { API_BASE } from '../lib/helios';
import { focusRing } from '../styles/design-tokens';

interface Epic {
  identifier: string;
  title: string;
  state: string;
  priority: number;
  labels: string[];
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

export default function WorkPage() {
  const [epics, setEpics] = useState<Epic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchEpics() {
      try {
        const resp = await fetch(`${API_BASE}/po/backlog?limit=100`, {
          headers: await apiHeaders(),
        });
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
      {loading && (
        <div
          className="text-center py-12 text-muted-foreground"
          role="status"
          aria-live="polite"
          aria-busy="true"
        >
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="mt-4">Loading epics...</p>
        </div>
      )}

      {error && (
        <Card role="alert" aria-live="assertive">
          <div className="p-4 text-center text-danger">
            <p className="font-medium">Error loading epics</p>
            <p className="mt-1 text-sm">{error}</p>
          </div>
        </Card>
      )}

      {!loading && !error && epics.length === 0 && (
        <Card>
          <div className="p-8 text-center text-muted-foreground">
            <p className="font-medium">No epics found</p>
            <p className="mt-2 text-sm">Create an epic to get started tracking your work.</p>
          </div>
        </Card>
      )}

      {!loading && !error && epics.length > 0 && (
        <div
          className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
          role="list"
          aria-label="Epics list"
        >
          {epics.map((epic) => (
            <div key={epic.identifier} role="listitem">
              <Link
                to={`/work/epics/${epic.identifier}`}
                className={`block min-h-11 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${focusRing}`}
                aria-label={`${epic.title}, ${epic.state}, Priority ${getPriorityLabel(epic.priority)}`}
              >
                <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
                  <div className="p-4">
                    <h2 className="text-lg font-semibold break-words">{epic.title}</h2>
                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      <Badge tone={getStateBadgeTone(epic.state)}>{epic.state}</Badge>
                      <Badge tone="info">Priority: {getPriorityLabel(epic.priority)}</Badge>
                    </div>
                    <div className="text-sm text-muted-foreground mt-3 break-words">
                      {epic.identifier}
                    </div>
                  </div>
                </Card>
              </Link>
            </div>
          ))}
        </div>
      )}
    </AdminPageShell>
  );
}
