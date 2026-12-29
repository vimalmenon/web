import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Code2, ClipboardList, Lightbulb, Sparkles } from 'lucide-react';
import { AdminPageShell, Badge, Card, ErrorNote, Skeleton } from '../components/ui';
import { getImprovements, type Improvement, type Priority, type Status } from '../lib/improvements';

type Source = 'Code Analyst' | 'Product Owner' | 'Oracle' | 'Other';

const sourceTone: Record<Source, 'success' | 'primary' | 'info' | 'neutral'> = {
  'Code Analyst': 'success',
  'Product Owner': 'primary',
  Oracle: 'info',
  Other: 'neutral',
};

const statusTone: Record<Status, 'info' | 'success' | 'danger' | 'warning' | 'neutral'> = {
  proposed: 'info',
  approved: 'success',
  rejected: 'danger',
  delayed: 'warning',
  converted: 'neutral',
};

const priorityTone: Record<Priority, 'danger' | 'warning' | 'info'> = {
  high: 'danger',
  medium: 'warning',
  low: 'info',
};

function getSource(proposer: string): Source {
  const lower = proposer.toLowerCase();
  if (lower.includes('code-analyst') || lower.includes('code analyst')) {
    return 'Code Analyst';
  }
  if (lower.includes('product-owner') || lower.includes('product owner')) {
    return 'Product Owner';
  }
  if (lower.includes('oracle')) {
    return 'Oracle';
  }
  return 'Other';
}

const sources: Source[] = ['Code Analyst', 'Product Owner', 'Oracle', 'Other'];

export default function ImprovementsPage() {
  const [improvements, setImprovements] = useState<Improvement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getImprovements({ limit: 100 });
      setImprovements(response.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load improvements');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <AdminPageShell
      title="Improvements"
      description="Improvement suggestions gathered from the Code Analyst, Product Owner, and Oracle."
      relatedLinks={[
        { to: '/work/stories', label: 'Work Stories' },
        { to: '/work/stories/burndown', label: 'Burndown' },
        { to: '/stories/backlog', label: 'Backlog' },
      ]}
    >
      <div className="space-y-6">
        <Card as="section">
          <div className="flex flex-wrap items-center gap-2">
            <Lightbulb aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />
            <h2 className="text-lg font-semibold">Suggestions</h2>
            <Badge tone="primary">{loading ? 'Loading…' : `${improvements.length} open`}</Badge>
          </div>
          <p className="mt-2 break-words text-sm text-muted whitespace-pre-wrap">
            Suggestions are grouped by the agent that proposed them. Product Ownership reviews and
            turns accepted suggestions into backlog stories.
          </p>
        </Card>

        {loading && improvements.length === 0 ? (
          <Card>
            <Skeleton rows={5} label="Loading improvements" />
          </Card>
        ) : error ? (
          <ErrorNote onRetry={() => void load()}>{error}</ErrorNote>
        ) : improvements.length === 0 ? (
          <Card>
            <p className="text-sm text-muted">No improvements recorded yet.</p>
          </Card>
        ) : (
          sources.map((source) => {
            const Icon =
              source === 'Code Analyst'
                ? Code2
                : source === 'Product Owner'
                  ? ClipboardList
                  : Sparkles;
            const items = improvements.filter(
              (improvement) => getSource(improvement.proposer) === source
            );
            if (items.length === 0 && source === 'Other') return null;
            return (
              <Card as="section" key={source}>
                <div className="flex flex-wrap items-center gap-2">
                  <Icon aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />
                  <h2 className="text-lg font-semibold">{source}</h2>
                  <Badge tone={sourceTone[source]}>{items.length} suggestion</Badge>
                </div>
                <div className="mt-4 space-y-3">
                  {items.length === 0 ? (
                    <p className="text-sm text-muted">No suggestions from {source}.</p>
                  ) : (
                    items.map((item) => (
                      <Link
                        key={item.id}
                        to={`/work/stories/improvements/${item.id}`}
                        className="block rounded-lg border border-border bg-surface/40 p-3 hover:bg-surface-muted/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <h3 className="min-w-0 flex-1 break-words font-medium">{item.title}</h3>
                          <Badge tone={statusTone[item.status]}>{item.status}</Badge>
                          <Badge tone={priorityTone[item.priority]}>{item.priority}</Badge>
                        </div>
                        <p className="mt-1 break-words text-sm text-muted whitespace-pre-wrap">
                          {item.description}
                        </p>
                      </Link>
                    ))
                  )}
                </div>
              </Card>
            );
          })
        )}
      </div>
    </AdminPageShell>
  );
}
