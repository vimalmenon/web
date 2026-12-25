import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, Card, EmptyNote, ErrorNote, Skeleton, type Tone } from './ui';
import {
  getAgentLessons,
  getAgentOutcomes,
  getAgentSelfImprovementSummary,
  retireAgentLesson,
  type AgentLesson,
  type AgentOutcome,
  type AgentSelfImprovementSummary,
} from '../lib/agentSelfImprovement';

function percent(rate: number | null): string {
  if (rate === null || Number.isNaN(rate)) return 'No verdict data';
  return `${Math.round(rate * 100)}%`;
}

function formatTimestamp(value: string | null): string {
  if (!value) return 'Never';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
}

function isHttpUrl(value: unknown): value is string {
  return typeof value === 'string' && /^https?:\/\//i.test(value.trim());
}

function evidenceLinks(outcome: AgentOutcome): string[] {
  const candidates = [outcome.evidence_url, ...(outcome.evidence_links ?? [])];
  return Array.from(new Set(candidates.filter((value): value is string => isHttpUrl(value))));
}

function signalTone(signal: string): Tone {
  const normalized = signal.toLowerCase();
  if (normalized === 'accepted' || normalized === 'correct') return 'success';
  if (normalized === 'rejected' || normalized === 'incorrect') return 'warning';
  return 'neutral';
}

interface PanelData {
  summary: AgentSelfImprovementSummary;
  outcomes: AgentOutcome[];
  lessons: AgentLesson[];
}

export default function AgentDetailSelfImprovement({
  agentId,
  loadSummary = getAgentSelfImprovementSummary,
  loadOutcomes = getAgentOutcomes,
  loadLessons = getAgentLessons,
  retireLesson = retireAgentLesson,
}: {
  agentId: string;
  loadSummary?: (agentId?: string) => Promise<AgentSelfImprovementSummary>;
  loadOutcomes?: (agentId: string, limit?: number) => Promise<AgentOutcome[]>;
  loadLessons?: (agentId: string) => Promise<AgentLesson[]>;
  retireLesson?: (agentId: string, lessonId: string) => Promise<AgentLesson>;
}) {
  const [data, setData] = useState<PanelData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retiringId, setRetiringId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setActionError(null);
    Promise.all([loadSummary(agentId), loadOutcomes(agentId, 20), loadLessons(agentId)])
      .then(([summary, outcomes, lessons]) => {
        if (!active) return;
        setData({ summary, outcomes, lessons });
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load self-improvement data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [agentId, loadLessons, loadOutcomes, loadSummary]);

  useEffect(() => load(), [load]);

  const handleRetire = async (lesson: AgentLesson) => {
    setRetiringId(lesson.id);
    setActionError(null);
    try {
      const retired = await retireLesson(agentId, lesson.id);
      setData((previous) => {
        if (!previous) return previous;
        const updatedLesson: AgentLesson = {
          ...lesson,
          ...retired,
          status: 'retired',
        };
        const wasActive = lesson.status === 'active';
        const summaryRow = previous.summary.agents.find((row) => row.agent_id === agentId);
        const agents = summaryRow
          ? previous.summary.agents.map((row) =>
              row.agent_id === agentId && wasActive
                ? {
                    ...row,
                    lesson_count: Math.max(0, row.lesson_count - 1),
                    retired_lesson_count: row.retired_lesson_count + 1,
                  }
                : row
            )
          : previous.summary.agents;
        return {
          ...previous,
          lessons: previous.lessons.map((item) => (item.id === lesson.id ? updatedLesson : item)),
          summary: { ...previous.summary, agents },
        };
      });
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Unable to retire this lesson.');
    } finally {
      setRetiringId(null);
    }
  };

  if (loading) {
    return (
      <Card className="min-w-0 sm:col-span-2">
        <h2 className="break-words font-semibold">Self-improvement</h2>
        <Skeleton rows={4} label="Loading self-improvement data" />
      </Card>
    );
  }
  if (error) {
    return (
      <Card className="min-w-0 sm:col-span-2">
        <h2 className="break-words font-semibold">Self-improvement</h2>
        <ErrorNote onRetry={() => load()}>{error}</ErrorNote>
      </Card>
    );
  }
  if (!data) {
    return (
      <Card className="min-w-0 sm:col-span-2">
        <h2 className="break-words font-semibold">Self-improvement</h2>
        <EmptyNote>No self-improvement data available for this agent yet.</EmptyNote>
      </Card>
    );
  }

  const { summary, outcomes, lessons } = data;
  const row = summary.agents.find((agent) => agent.agent_id === agentId);
  const activeLessons = lessons.filter((lesson) => lesson.status === 'active');
  const activeCount = row?.lesson_count ?? activeLessons.length;
  const lessonCap = row?.lesson_cap ?? summary.lesson_cap;
  const history = row?.history ?? [];

  return (
    <Card className="min-w-0 sm:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="break-words font-semibold">Self-improvement</h2>
          <p className="break-words text-sm text-muted">
            Guardrails, lessons and feedback outcomes for this agent.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          aria-label="Refresh self-improvement data"
          onClick={() => load()}
        >
          Refresh
        </Button>
      </div>

      <div className="mt-4 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="min-w-0 rounded-card border border-border p-3">
          <p className="text-xs font-medium text-muted">Active lessons</p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="text-2xl font-semibold">{activeCount}</span>
            <span className="break-words text-sm text-muted">of {lessonCap} cap</span>
            {row?.lesson_set_over_cap && <Badge tone="danger">Over cap</Badge>}
          </div>
        </div>
        <div className="min-w-0 rounded-card border border-border p-3">
          <p className="text-xs font-medium text-muted">Acceptance rate</p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <Badge tone={row?.acceptance_rate == null ? 'neutral' : 'info'}>
              {percent(row?.acceptance_rate ?? null)}
            </Badge>
            <span className="break-words text-sm text-muted">
              {row ? `${row.accepted} accepted · ${row.rejected} rejected` : 'No verdicts yet'}
            </span>
          </div>
          {row && (
            <p className="mt-1 break-words text-xs text-muted">
              Digest status: {row.digest_last_status}
              {row.digest_last_success_at
                ? ` · last success ${formatTimestamp(row.digest_last_success_at)}`
                : ''}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 min-w-0">
        <h3 className="text-sm font-semibold">Acceptance-rate trend</h3>
        {history.length === 0 ? (
          <EmptyNote>No acceptance-rate history yet.</EmptyNote>
        ) : (
          <ul className="mt-2 flex flex-col gap-2" aria-label="Acceptance-rate trend">
            {history.map((point) => (
              <li key={point.date} className="min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-medium">{point.date}</span>
                  <span className="break-words text-muted">
                    {percent(point.acceptance_rate)} ({point.accepted} accepted · {point.rejected}{' '}
                    rejected)
                  </span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded bg-surface-muted">
                  <div
                    className="h-full rounded bg-primary"
                    style={{
                      width: `${Math.round((point.acceptance_rate ?? 0) * 100)}%`,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-4 min-w-0">
        <h3 className="text-sm font-semibold">Lessons</h3>
        {lessons.length === 0 ? (
          <EmptyNote>No lessons recorded for this agent yet.</EmptyNote>
        ) : (
          <ul className="mt-2 flex flex-col gap-3" aria-label="Agent lessons">
            {lessons.map((lesson) => {
              const busy = retiringId === lesson.id;
              return (
                <li key={lesson.id} className="min-w-0 rounded-card border border-border p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm">{lesson.text}</p>
                      <p className="mt-1 break-words text-xs text-muted">
                        {lesson.scope}
                        {lesson.scope_id ? ` · ${lesson.scope_id}` : ''} · v{lesson.version} ·{' '}
                        {lesson.hit_count} uses
                        {lesson.source_outcome_id ? ` · source ${lesson.source_outcome_id}` : ''}
                      </p>
                      {lesson.evidence && (
                        <p className="mt-1 break-words text-xs text-muted">
                          Evidence: {lesson.evidence}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <Badge tone={lesson.status === 'active' ? 'success' : 'neutral'}>
                        {lesson.status}
                      </Badge>
                      {lesson.status === 'active' && (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busy || retiringId !== null}
                          aria-busy={busy}
                          aria-label={`Retire lesson ${lesson.id}`}
                          onClick={() => void handleRetire(lesson)}
                        >
                          {busy ? 'Retiring…' : 'Retire'}
                        </Button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {actionError && (
          <div role="alert" className="mt-2 break-words text-sm text-danger">
            {actionError}
          </div>
        )}
      </div>

      <div className="mt-4 min-w-0">
        <h3 className="text-sm font-semibold">Recent outcomes</h3>
        {outcomes.length === 0 ? (
          <EmptyNote>No recent outcomes for this agent yet.</EmptyNote>
        ) : (
          <ul className="mt-2 flex flex-col gap-3" aria-label="Recent agent outcomes">
            {outcomes.map((outcome) => {
              const links = evidenceLinks(outcome);
              return (
                <li key={outcome.id} className="min-w-0 rounded-card border border-border p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={signalTone(outcome.signal)}>{outcome.signal}</Badge>
                    <span className="break-words text-sm font-medium">{outcome.source}</span>
                    {outcome.story_id && (
                      <Badge tone="neutral" wrap>
                        {outcome.story_id}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 break-words text-xs text-muted">
                    {formatTimestamp(outcome.timestamp)}
                  </p>
                  {outcome.evidence && (
                    <p className="mt-1 break-words text-sm">{outcome.evidence}</p>
                  )}
                  {links.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {links.map((link, index) => (
                        <a
                          key={link}
                          href={link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-medium text-primary underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                          <span className="break-all">Evidence link {index + 1}</span>
                        </a>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Card>
  );
}
