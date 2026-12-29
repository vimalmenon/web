import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Code2, ClipboardList, Lightbulb, Sparkles } from 'lucide-react';
import { AdminPageShell, Badge, Card, ErrorNote } from '../components/ui';
import { listImprovements, type Improvement, type ImprovementStatus } from '../lib/improvements';

type Source = 'Code Analyst' | 'Product Owner' | 'Oracle';

const sourceTone: Record<Source, 'success' | 'primary' | 'info'> = {
  'Code Analyst': 'success',
  'Product Owner': 'primary',
  Oracle: 'info',
};

// Map proposer IDs to display sources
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
  // Default to Oracle for unknown proposers
  return 'Oracle';
}

const statusBadge: Record<
  ImprovementStatus,
  'primary' | 'success' | 'warning' | 'danger' | 'info'
> = {
  proposed: 'primary',
  approved: 'success',
  rejected: 'danger',
  delayed: 'warning',
  converted: 'info',
};

export default function ImprovementsPage() {
  const [improvements, setImprovements] = useState<Improvement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await listImprovements({ limit: 100 });
        if (!cancelled) {
          setImprovements(response.items);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load improvements');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const sources: Source[] = ['Code Analyst', 'Product Owner', 'Oracle'];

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
          <div className="flex items-center gap-2">
            <Lightbulb aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />
            <h2 className="text-lg font-semibold">Suggestions</h2>
            <Badge tone="primary">{loading ? 'Loading…' : `${improvements.length} open`}</Badge>
          </div>
          <p className="mt-2 break-words text-sm text-muted whitespace-pre-wrap">
            Suggestions are grouped by the agent that proposed them. Product Ownership reviews and
            turns accepted suggestions into backlog stories.
          </p>
        </Card>

        {error && <ErrorNote>{error}</ErrorNote>}

        {loading ? (
          <Card>
            <p className="text-sm text-muted">Loading improvements…</p>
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
                      <div
                        key={item.id}
                        className="rounded-lg border border-border bg-surface/40 p-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <h3 className="break-words font-medium">{item.title}</h3>
                          <Badge tone={statusBadge[item.status]}>{item.status}</Badge>
                        </div>
                        <p className="mt-1 break-words text-sm text-muted whitespace-pre-wrap">
                          {item.description}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted">
                          <span>Priority: {item.priority}</span>
                          <span>•</span>
                          <span>Scope: {item.scope}</span>
                          <span>•</span>
                          <span>Category: {item.category}</span>
                        </div>
                        {item.story_id && (
                          <div className="mt-2 text-xs">
                            <Link
                              to={`/stories/${item.story_id}`}
                              className="text-primary hover:underline"
                            >
                              View linked story →
                            </Link>
                          </div>
                        )}
                      </div>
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
