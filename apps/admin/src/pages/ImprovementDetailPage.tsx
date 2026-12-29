import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Clock, ExternalLink, XCircle } from 'lucide-react';
import { AdminPageShell, Badge, Button, Card, ErrorNote, Skeleton } from '../components/ui';
import { Breadcrumb } from '../components/Breadcrumb';
import {
  getImprovement,
  improvementEvidence,
  improvementStatusKey,
  improvementStatusLabel,
  updateImprovementStatus,
  type Improvement,
  type Status,
} from '../lib/improvements';

const statusTone: Record<string, 'info' | 'success' | 'danger' | 'warning' | 'primary'> = {
  proposed: 'info',
  approved: 'success',
  rejected: 'danger',
  delayed: 'warning',
  converted: 'primary',
};

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', {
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
  const [notFound, setNotFound] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setNotFound(false);
    if (!id) {
      setError('No improvement ID provided.');
      setLoading(false);
      return;
    }
    getImprovement(id)
      .then((result) => {
        if (cancelled) return;
        if (!result) {
          setImprovement(null);
          setNotFound(true);
        } else {
          setImprovement(result);
        }
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : 'Failed to load improvement.';
        if (/\b404\b/.test(message) || /not found/i.test(message)) {
          setImprovement(null);
          setNotFound(true);
        } else {
          setError(message);
        }
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, reloadToken]);

  const handleStatusChange = async (newStatus: Status) => {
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

  const relatedLinks = [{ to: '/work/stories/improvements', label: 'Back to Improvements' }];
  const breadcrumbItems = [
    { label: 'Work', href: '/work/epics' },
    { label: 'Improvements', href: '/work/stories/improvements' },
    { label: improvement?.title || id || 'Improvement' },
  ];

  if (loading) {
    return (
      <AdminPageShell
        title="Improvement details"
        relatedLinks={relatedLinks}
        breadcrumb={<Breadcrumb items={breadcrumbItems} />}
      >
        <Skeleton rows={8} label="Loading improvement details" />
      </AdminPageShell>
    );
  }

  if (error) {
    return (
      <AdminPageShell
        title="Improvement details"
        relatedLinks={relatedLinks}
        breadcrumb={<Breadcrumb items={breadcrumbItems} />}
      >
        <ErrorNote onRetry={() => setReloadToken((token) => token + 1)}>{error}</ErrorNote>
      </AdminPageShell>
    );
  }

  if (notFound || !improvement) {
    return (
      <AdminPageShell
        title="Improvement not found"
        relatedLinks={relatedLinks}
        breadcrumb={<Breadcrumb items={breadcrumbItems} />}
      >
        <ErrorNote>Improvement not found.</ErrorNote>
      </AdminPageShell>
    );
  }

  const statusKey = improvementStatusKey(improvement.status);
  const statusLabel = improvementStatusLabel(improvement.status);
  const evidence = improvementEvidence(improvement);
  const storyId = improvement.story_id ?? null;
  const epicId = improvement.epic_id ?? null;

  return (
    <AdminPageShell
      title={improvement.title}
      relatedLinks={relatedLinks}
      breadcrumb={<Breadcrumb items={breadcrumbItems} />}
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Badge tone={statusTone[statusKey]}>{statusLabel}</Badge>
        <Badge tone="neutral">Priority {improvement.priority ?? '—'}</Badge>
        {improvement.category && <Badge tone="neutral">{improvement.category}</Badge>}
        {improvement.scope && <Badge tone="neutral">{improvement.scope}</Badge>}
      </div>

      <Card className="mb-4 min-w-0">
        <h2 className="break-words font-semibold">Description</h2>
        <p className="mt-2 break-words whitespace-pre-wrap text-sm text-muted">
          {improvement.description || 'No description.'}
        </p>
      </Card>

      <Card className="mb-4 min-w-0">
        <h2 className="break-words font-semibold">Acceptance criteria</h2>
        <p className="mt-2 break-words whitespace-pre-wrap text-sm text-muted">
          {improvement.acceptance_criteria || 'No acceptance criteria.'}
        </p>
      </Card>

      {evidence.length > 0 && (
        <Card className="mb-4 min-w-0">
          <h2 className="break-words font-semibold">Evidence</h2>
          <ul className="mt-2 space-y-2">
            {evidence.map((entry) => (
              <li key={entry} className="min-w-0 break-words">
                {/^https?:\/\//i.test(entry) ? (
                  <a
                    href={entry}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <ExternalLink aria-hidden className="h-3 w-3 shrink-0" />
                    <span className="break-words">{entry}</span>
                  </a>
                ) : (
                  <span className="break-words text-sm text-muted">{entry}</span>
                )}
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
            <dd className="min-w-0 break-words">{improvement.proposer || 'Unknown'}</dd>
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

      {statusKey === 'proposed' && (
        <Card className="mb-4 min-w-0">
          <h2 className="mb-3 break-words font-semibold">Actions</h2>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              disabled={updating}
              onClick={() => void handleStatusChange('approved')}
              className="min-h-11 w-full sm:w-auto"
            >
              <CheckCircle2 aria-hidden className="h-4 w-4 shrink-0" />
              <span className="break-words">Approve</span>
            </Button>
            <Button
              variant="outline"
              disabled={updating}
              onClick={() => void handleStatusChange('rejected')}
              className="min-h-11 w-full sm:w-auto"
            >
              <XCircle aria-hidden className="h-4 w-4 shrink-0" />
              <span className="break-words">Reject</span>
            </Button>
            <Button
              variant="outline"
              disabled={updating}
              onClick={() => void handleStatusChange('delayed')}
              className="min-h-11 w-full sm:w-auto"
            >
              <Clock aria-hidden className="h-4 w-4 shrink-0" />
              <span className="break-words">Delay</span>
            </Button>
          </div>
        </Card>
      )}

      {statusKey === 'converted' && (
        <Card className="mb-4 min-w-0">
          <h2 className="mb-3 break-words font-semibold">Converted To</h2>
          <div className="space-y-2 text-sm">
            {storyId && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 break-words text-muted">Story:</span>
                <Link
                  to={`/work/stories/epics/${storyId}`}
                  className="min-w-0 break-words text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  {storyId}
                </Link>
              </div>
            )}
            {epicId && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 break-words text-muted">Epic:</span>
                <Link
                  to={`/work/epics/${epicId}`}
                  className="min-w-0 break-words text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  {epicId}
                </Link>
              </div>
            )}
          </div>
        </Card>
      )}
    </AdminPageShell>
  );
}
