import { useEffect, useState } from 'react';
import { Badge, Button, Card, DataTable, EmptyNote, ErrorNote, Skeleton, type Column } from './ui';
import {
  getAgentSelfImprovementSummary,
  type AgentAcceptancePoint,
  type AgentSelfImprovementRow,
  type AgentSelfImprovementSummary,
} from '../lib/agentSelfImprovement';

function percent(rate: number | null): string {
  if (rate === null || Number.isNaN(rate)) return 'No verdicts';
  return `${Math.round(rate * 100)}%`;
}

function formatTimestamp(value: string | null): string {
  if (!value) return 'Never';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
}

function AcceptanceHistory({ points }: { points: AgentAcceptancePoint[] }) {
  if (points.length === 0) {
    return <span className="text-xs text-muted">No verdict history</span>;
  }
  return (
    <ul className="flex min-w-0 flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
      {points.map((point) => (
        <li key={point.date} className="break-words sm:whitespace-nowrap">
          <span className="font-medium text-foreground">{point.date.slice(5)}</span>{' '}
          {percent(point.acceptance_rate)} ({point.accepted}/{point.feedback_total})
        </li>
      ))}
    </ul>
  );
}

const columns: Column<AgentSelfImprovementRow>[] = [
  {
    key: 'agent',
    header: 'Agent',
    render: (row) => (
      <a
        href={`/agents/${encodeURIComponent(row.agent_id)}`}
        aria-label={`Open ${row.agent_id} details`}
        className="inline-flex min-h-11 items-center rounded-lg font-medium text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <span className="min-w-0 break-words wrap-anywhere">{row.agent_id}</span>
      </a>
    ),
  },
  {
    key: 'acceptance',
    header: 'Acceptance rate',
    render: (row) => (
      <div className="flex min-w-0 flex-col gap-1">
        <Badge tone={row.acceptance_rate === null ? 'neutral' : 'info'} wrap>
          {percent(row.acceptance_rate)}
        </Badge>
        <span className="text-xs text-muted">
          {row.accepted} accepted · {row.rejected} rejected
        </span>
      </div>
    ),
  },
  {
    key: 'history',
    header: 'Over time',
    render: (row) => <AcceptanceHistory points={row.history} />,
  },
  {
    key: 'lessons',
    header: 'Lessons',
    render: (row) => (
      <div className="flex min-w-0 flex-wrap items-center gap-1">
        <span>
          {row.lesson_count} / {row.lesson_cap} active
        </span>
        <span className="text-xs text-muted">({row.retired_lesson_count} retired)</span>
        {row.lesson_set_over_cap && <Badge tone="danger">Over cap</Badge>}
      </div>
    ),
  },
  {
    key: 'digest',
    header: 'Digest',
    render: (row) => (
      <div className="flex min-w-0 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-1">
          <Badge tone={row.digest_success ? 'success' : 'warning'} wrap>
            {row.digest_last_status}
          </Badge>
          {row.digest_stale && row.digest_last_status !== 'never' && (
            <Badge tone="warning">Stale</Badge>
          )}
        </span>
        <span className="text-xs text-muted">
          Last success: {formatTimestamp(row.digest_last_success_at)}
        </span>
        {row.digest_last_error && (
          <span className="text-xs text-danger break-words">{row.digest_last_error}</span>
        )}
      </div>
    ),
  },
];

export default function AgentSelfImprovementPanel({
  loadSummary = getAgentSelfImprovementSummary,
}: {
  loadSummary?: () => Promise<AgentSelfImprovementSummary>;
} = {}) {
  const [summary, setSummary] = useState<AgentSelfImprovementSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    loadSummary()
      .then((result) => {
        setSummary(result);
      })
      .catch((err: unknown) => {
        setError(
          err instanceof Error ? err.message : 'Unable to load agent self-improvement summary.'
        );
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    loadSummary()
      .then((result) => {
        if (active) setSummary(result);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : 'Unable to load agent self-improvement summary.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadSummary]);

  if (loading) {
    return <Skeleton rows={4} label="Loading agent self-improvement metrics" />;
  }
  if (error) {
    return <ErrorNote onRetry={load}>{error}</ErrorNote>;
  }
  if (!summary) {
    return <EmptyNote>No self-improvement metrics available yet.</EmptyNote>;
  }

  const job = summary.digest_job;
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="min-w-0">
          <p className="text-xs font-medium text-muted">Agents tracked</p>
          <p className="mt-1 text-2xl font-semibold">{summary.agent_count}</p>
        </Card>
        <Card className="min-w-0">
          <p className="text-xs font-medium text-muted">Acceptance window</p>
          <p className="mt-1 text-2xl font-semibold">{summary.history_days}d</p>
        </Card>
        <Card className="min-w-0">
          <p className="text-xs font-medium text-muted">Lesson cap</p>
          <p className="mt-1 text-2xl font-semibold">{summary.lesson_cap}</p>
        </Card>
        <Card className="min-w-0">
          <p className="text-xs font-medium text-muted">Digest job</p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <Badge tone={job.stale || job.last_status === 'failed' ? 'warning' : 'success'}>
              {job.last_status}
            </Badge>
            {job.stale && <Badge tone="warning">Stale</Badge>}
          </div>
          <p className="mt-1 text-xs text-muted break-words">
            Last run: {formatTimestamp(job.last_run_at)}
          </p>
        </Card>
      </div>

      {summary.alerts.length > 0 ? (
        <Card className="min-w-0 border-warning/40">
          <h3 className="text-sm font-semibold">Guardrail alerts</h3>
          <ul className="mt-2 flex flex-col gap-2" role="list" aria-label="Guardrail alerts">
            {summary.alerts.map((alert) => (
              <li
                key={`${alert.kind}:${alert.agent_id}`}
                className="flex flex-wrap items-center gap-2"
              >
                <Badge tone={alert.severity === 'critical' ? 'danger' : 'warning'}>
                  {alert.severity}
                </Badge>
                <span className="break-words text-sm">{alert.message}</span>
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <Card className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="success">All guardrails healthy</Badge>
            <span className="text-sm text-muted">No digest staleness or lesson-cap alerts.</span>
          </div>
        </Card>
      )}

      <Card className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold">Per-agent acceptance, lessons and digest</h3>
            <p className="text-xs text-muted">
              Acceptance-rate history over the last {summary.history_days} days of outcomes.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={load}>
            Refresh
          </Button>
        </div>
        <DataTable
          columns={columns}
          rows={summary.agents}
          rowKey={(row) => row.agent_id}
          emptyLabel="No agent outcomes or lessons recorded yet."
        />
      </Card>
    </div>
  );
}
