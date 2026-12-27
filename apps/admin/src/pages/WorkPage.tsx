import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, Badge } from '../components/ui';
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
        const resp = await fetch(`${API_BASE}/po/issues`, { headers: await apiHeaders() });
        if (!resp.ok) throw new Error(`Failed to fetch issues: ${resp.status}`);
        const data = await resp.json();
        const issues = data.items || [];
        
        const epicList = issues.filter((issue: any) => 
          issue.labels?.includes('epic')
        );
        
        setEpics(epicList);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch epics');
      } finally {
        setLoading(false);
      }
    }

    fetchEpics();
  }, []);

  const breadcrumbItems = [
    { label: 'Work' }
  ];

  const getStateBadgeTone = (state: string) => {
    const tones: Record<string, 'primary' | 'success' | 'warning' | 'danger' | 'info'> = {
      'Backlog': 'info',
      'Ready': 'warning',
      'In Progress': 'primary',
      'In Review': 'warning',
      'Done': 'success',
      'Archived': 'info'
    };
    return tones[state] || 'info';
  };

  const getPriorityLabel = (priority: number) => {
    const labels: Record<number, string> = {
      0: 'None',
      1: 'Urgent',
      2: 'High',
      3: 'Medium',
      4: 'Low'
    };
    return labels[priority] || 'Unknown';
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <Breadcrumb items={breadcrumbItems} />
        <div className="text-center py-12">Loading epics...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <Breadcrumb items={breadcrumbItems} />
        <Card>
          <div className="p-4 text-center text-red-600">Error: {error}</div>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <Breadcrumb items={breadcrumbItems} />
      
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Work</h1>
        <p className="text-muted-foreground mt-2">
          View and manage epics and their child stories
        </p>
      </div>

      {epics.length === 0 ? (
        <Card>
          <div className="p-4 text-center text-muted-foreground">
            No epics found. Create an epic to get started.
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {epics.map((epic) => (
            <Link key={epic.identifier} to={`/work/epics/${epic.identifier}`}>
              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <div className="p-4">
                  <h2 className="text-lg font-semibold">{epic.title}</h2>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge tone={getStateBadgeTone(epic.state)}>
                      {epic.state}
                    </Badge>
                    <Badge tone="info">
                      Priority: {getPriorityLabel(epic.priority)}
                    </Badge>
                  </div>
                  <div className="text-sm text-muted-foreground mt-3">
                    {epic.identifier}
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
