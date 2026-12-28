import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Clock, ExternalLink, XCircle } from 'lucide-react';
import {
  AdminPageShell,
  Badge,
  Button,
  Card,
  EmptyNote,
  ErrorNote,
  Skeleton,
} from '../components/ui';

export type ImprovementStatus = 'proposed' | 'approved' | 'rejected' | 'delayed' | 'converted';

export interface Improvement {
  id: string;
  title: string;
  description: string;
  acceptance_criteria: string;
  priority: number;
  category: string;
  scope: string;
  evidence: string[];
  proposer: string;
  status: ImprovementStatus;
  created_at: string;
  updated_at: string;
  story_id?: string;
  epic_id?: string;
}

const statusTone: Record<ImprovementStatus, 'info' | 'success' | 'danger' | 'warning' | 'primary'> =
  {
    proposed: 'info',
    approved: 'success',
    rejected: 'danger',
    delayed: 'warning',
    converted: 'primary',
  };

const statusLabel: Record<ImprovementStatus, string> = {
  proposed: 'Proposed',
  approved: 'Approved',
  rejected: 'Rejected',
  delayed: 'Delayed',
  converted: 'Converted',
};

// Mock data - in production this would come from GET /api/v1/improvements/:id
const mockImprovements: Improvement[] = [
  {
    id: 'imp-1',
    title: 'Raise test coverage on route inventory',
    description:
      'Add regression tests for the route manifest and overlap report so route moves fail fast.',
    acceptance_criteria:
      '- Route manifest has 90%+ coverage\n- Overlap report has tests for duplicate detection\n- CI passes with new tests',
    priority: 2,
    category: 'Code Quality',
    scope: 'Backend',
    evidence: ['https://github.com/vimalmenon/web/pull/123', 'https://sonarcloud.io/project/tests'],
    proposer: 'Code Analyst',
    status: 'proposed',
    created_at: '2026-12-20T10:00:00Z',
    updated_at: '2026-12-20T10:00:00Z',
  },
  {
    id: 'imp-2',
    title: 'Extract shared progress-bar primitive',
    description:
      'Progress bars are duplicated across pages; consolidate them into a shared ui/* component.',
    acceptance_criteria:
      '- Shared ProgressBar component in components/ui\n- All existing progress bars migrated\n- Visual regression tests pass',
    priority: 3,
    category: 'Code Quality',
    scope: 'Frontend',
    evidence: ['https://github.com/vimalmenon/web/issues/456'],
    proposer: 'Code Analyst',
    status: 'approved',
    created_at: '2026-12-19T14:30:00Z',
    updated_at: '2026-12-21T09:15:00Z',
  },
  {
    id: 'imp-3',
    title: 'Split large stories into smaller deliveries',
    description:
      'Stories spanning more than one page of work should be broken down so each lands in one PR.',
    acceptance_criteria:
      '- Stories > 1 page of work are split\n- Each story has clear acceptance criteria\n- Stories can be completed in single PR',
    priority: 1,
    category: 'Process',
    scope: 'Product',
    evidence: [],
    proposer: 'Product Owner',
    status: 'converted',
    created_at: '2026-12-18T11:00:00Z',
    updated_at: '2026-12-22T16:45:00Z',
    story_id: 'COM-100',
    epic_id: 'COM-10',
  },
];

async function fetchImprovement(id: string): Promise<Improvement | null> {
  // Mock API call - in production: GET /api/v1/improvements/:id
  await new Promise((resolve) => setTimeout(resolve, 300));
  return mockImprovements.find((imp) => imp.id === id) ?? null;
}

async function updateImprovementStatus(
  id: string,
  status: ImprovementStatus
): Promise<Improvement> {
  // Mock API call - in production: PATCH /api/v1/improvements/:id
  await new Promise((resolve) => setTimeout(resolve, 200));
  const improvement = mockImprovements.find((imp) => imp.id === id);
  if (!improvement) throw new Error('Improvement not found');
  return { ...improvement, status, updated_at: new Date().toISOString() };
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ImprovementDetailPage() {
  const { id } = useParams();
  const [improvement, setImprovement] = useState<Improvement | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    if (!id) {
      setError('No improvement ID provided.');
      setLoading(false);
      return;
    }
    fetchImprovement(id)
      .then((result) => {
        if (cancelled) return;
        setImprovement(result);
        setLoading(false);
      })
      .catch((err: Error) => {
        if (cancelled) return;
        setError(err.message || 'Failed to load improvement.');
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleStatusChange = async (newStatus: ImprovementStatus) => {
    if (!id || updating) return;
    setUpdating(true);
    try {
      const updated = await updateImprovementStatus(id, newStatus);
      setImprovement(updated);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <AdminPageShell
        title="Loading..."
        relatedLinks={[{ to: '/work/stories/improvements', label: 'Back to Improvements' }]}
      >
        <Skeleton rows={8} label="Loading improvement details" />
      </AdminPageShell>
    );
  }

  if (error) {
    return (
      <AdminPageShell
        title="Error"
        relatedLinks={[{ to: '/work/stories/improvements', label: 'Back to Improvements' }]}
      >
        <ErrorNote onRetry={() => window.location.reload()}>{error}</ErrorNote>
      </AdminPageShell>
    );
  }

  if (!improvement) {
    return (
      <AdminPageShell
        title="Not Found"
        relatedLinks={[{ to: '/work/stories/improvements', label: 'Back to Improvements' }]}
      >
        <EmptyNote>Improvement not found.</EmptyNote>
      </AdminPageShell>
    );
  }

  return (
    <AdminPageShell
      title={improvement.title}
      relatedLinks={[{ to: '/work/stories/improvements', label: 'Back to Improvements' }]}
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Badge tone={statusTone[improvement.status]}>{statusLabel[improvement.status]}</Badge>
        <Badge tone="neutral">Priority {improvement.priority}</Badge>
        <Badge tone="neutral">{improvement.category}</Badge>
        <Badge tone="neutral">{improvement.scope}</Badge>
      </div>

      <Card className="mb-4 min-w-0">
        <h2 className="break-words font-semibold">Description</h2>
        <p className="mt-2 break-words whitespace-pre-wrap text-sm text-muted">
          {improvement.description}
        </p>
      </Card>

      <Card className="mb-4 min-w-0">
        <h2 className="break-words font-semibold">Acceptance Criteria</h2>
        <p className="mt-2 break-words whitespace-pre-wrap text-sm text-muted">
          {improvement.acceptance_criteria}
        </p>
      </Card>

      {improvement.evidence.length > 0 && (
        <Card className="mb-4 min-w-0">
          <h2 className="break-words font-semibold">Evidence</h2>
          <ul className="mt-2 space-y-2">
            {improvement.evidence.map((url) => (
              <li key={url} className="min-w-0 break-words">
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <ExternalLink aria-hidden className="h-3 w-3 shrink-0" />
                  <span className="break-words">{url}</span>
                </a>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card className="mb-4 min-w-0">
        <h2 className="break-words font-semibold">Details</h2>
        <dl className="mt-2 space-y-2 text-sm">
          <div className="flex flex-wrap gap-2">
            <dt className="min-w-0 break-words text-muted">Proposer:</dt>
            <dd className="min-w-0 break-words">{improvement.proposer}</dd>
          </div>
          <div className="flex flex-wrap gap-2">
            <dt className="min-w-0 break-words text-muted">Created:</dt>
            <dd className="min-w-0 break-words">{formatDate(improvement.created_at)}</dd>
          </div>
          <div className="flex flex-wrap gap-2">
            <dt className="min-w-0 break-words text-muted">Updated:</dt>
            <dd className="min-w-0 break-words">{formatDate(improvement.updated_at)}</dd>
          </div>
        </dl>
      </Card>

      {improvement.status === 'proposed' && (
        <Card className="mb-4 min-w-0">
          <h2 className="mb-3 break-words font-semibold">Actions</h2>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              disabled={updating}
              onClick={() => handleStatusChange('approved')}
              className="min-h-11 w-full sm:w-auto"
            >
              <CheckCircle2 aria-hidden className="h-4 w-4 shrink-0" />
              <span className="break-words">Approve</span>
            </Button>
            <Button
              variant="outline"
              disabled={updating}
              onClick={() => handleStatusChange('rejected')}
              className="min-h-11 w-full sm:w-auto"
            >
              <XCircle aria-hidden className="h-4 w-4 shrink-0" />
              <span className="break-words">Reject</span>
            </Button>
            <Button
              variant="outline"
              disabled={updating}
              onClick={() => handleStatusChange('delayed')}
              className="min-h-11 w-full sm:w-auto"
            >
              <Clock aria-hidden className="h-4 w-4 shrink-0" />
              <span className="break-words">Delay</span>
            </Button>
          </div>
        </Card>
      )}

      {improvement.status === 'converted' && (
        <Card className="mb-4 min-w-0">
          <h2 className="mb-3 break-words font-semibold">Converted To</h2>
          <div className="space-y-2 text-sm">
            {improvement.story_id && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 break-words text-muted">Story:</span>
                <Link
                  to={`/work/stories/epics/${improvement.story_id}`}
                  className="min-w-0 break-words text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  {improvement.story_id}
                </Link>
              </div>
            )}
            {improvement.epic_id && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 break-words text-muted">Epic:</span>
                <Link
                  to={`/work/stories/epics/${improvement.epic_id}`}
                  className="min-w-0 break-words text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  {improvement.epic_id}
                </Link>
              </div>
            )}
          </div>
        </Card>
      )}
    </AdminPageShell>
  );
}
