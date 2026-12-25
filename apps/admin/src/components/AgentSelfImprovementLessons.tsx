import { Badge, Button, EmptyNote } from './ui';
import type { AgentLesson } from '../lib/agentSelfImprovement';

export function AgentSelfImprovementLessons({
  lessons,
  retiringId,
  actionError,
  onRetire,
}: {
  lessons: AgentLesson[];
  retiringId: string | null;
  actionError: string | null;
  onRetire: (lesson: AgentLesson) => void;
}) {
  return (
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
                        onClick={() => onRetire(lesson)}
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
  );
}
