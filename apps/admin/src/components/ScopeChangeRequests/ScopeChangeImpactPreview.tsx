import { profileLabel } from '../../lib/profileLabels';
import type { ScopeImpactPreview } from '../../lib/oracle';
import { Badge, Card, EmptyNote, ErrorNote, Skeleton } from '../ui';

export function ScopeChangeImpactPreview({
  impact,
  loading,
  error,
  onRetry,
}: {
  impact: ScopeImpactPreview | null;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}) {
  const allocation = impact?.allocation_impact ?? null;
  const sprint = impact?.active_sprint ?? null;

  return (
    <Card className="mt-4 min-w-0">
      <h4 className="break-words text-base font-semibold">Impact preview</h4>
      <p className="mt-1 break-words text-sm text-muted">
        Simulated effect on PO allocation percentages, active sprint capacity, and feature rollups
        before applying this change.
      </p>

      {loading ? (
        <div className="mt-3">
          <Skeleton rows={4} />
        </div>
      ) : error ? (
        <div className="mt-3">
          <ErrorNote onRetry={onRetry}>Could not load the impact preview.</ErrorNote>
        </div>
      ) : !impact ? (
        <div className="mt-3">
          <EmptyNote>No impact preview available.</EmptyNote>
        </div>
      ) : (
        <div className="mt-3 space-y-4">
          <section aria-label="Impact warnings" className="min-w-0">
            <h5 className="break-words text-sm font-semibold">Conflicts and warnings</h5>
            {impact.warnings.length === 0 ? (
              <p className="mt-1 break-words text-sm text-muted">
                No conflicts or over-allocation warnings.
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {impact.warnings.map((warning, index) => (
                  <li
                    key={`${warning.kind}:${warning.feature ?? warning.profile ?? index}`}
                    className="flex min-w-0 flex-wrap items-start gap-2"
                  >
                    <Badge tone={warning.kind === 'over_allocation' ? 'warning' : 'danger'} wrap>
                      {warning.kind === 'over_allocation'
                        ? 'Over-allocation'
                        : 'Active sprint conflict'}
                    </Badge>
                    <span className="min-w-0 break-words wrap-anywhere text-sm">
                      {warning.message}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-label="PO allocation impact" className="min-w-0">
            <h5 className="break-words text-sm font-semibold">PO allocation percentages</h5>
            {allocation ? (
              <>
                <p className="mt-1 break-words text-sm text-muted">
                  Active sprint stories: {allocation.total_active_stories} (untagged{' '}
                  {allocation.untagged_active_count}) · projected after change:{' '}
                  {allocation.projected_active_stories}
                </p>
                <ul className="mt-2 space-y-2">
                  {allocation.profiles.map((profile) => (
                    <li
                      key={profile.name}
                      className="min-w-0 rounded border border-border bg-surface-muted/30 p-2 text-sm"
                    >
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="break-words font-medium">
                          {profileLabel(profile.name)}
                        </span>
                        {profile.over_allocated && (
                          <Badge tone="warning" wrap>
                            Over-allocated
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1 break-words text-xs text-muted">
                        Target {profile.target_pct}% · Current {profile.current_pct}% (
                        {profile.current_count}) · Projected {profile.projected_pct}% (
                        {profile.projected_count}) · Change {profile.delta_pct > 0 ? '+' : ''}
                        {profile.delta_pct}pt
                      </p>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-1 break-words text-sm text-muted">Allocation impact unavailable.</p>
            )}
          </section>

          <section aria-label="Active sprint capacity impact" className="min-w-0">
            <h5 className="break-words text-sm font-semibold">Active sprint capacity</h5>
            {sprint ? (
              <>
                <p className="mt-1 break-words text-sm">
                  {sprint.total_stories} active · {sprint.affected_count} affected ·{' '}
                  {sprint.remaining_capacity} remaining ({sprint.capacity_after_pct}% capacity after
                  change)
                </p>
                {sprint.affected_story_ids.length > 0 && (
                  <p className="mt-1 break-words wrap-anywhere text-sm text-muted">
                    Affected stories: {sprint.affected_story_ids.join(', ')}
                  </p>
                )}
                {Object.keys(sprint.states).length > 0 && (
                  <p className="mt-1 break-words text-xs text-muted">
                    States:{' '}
                    {Object.entries(sprint.states)
                      .map(([state, count]) => `${state} ${count}`)
                      .join(' · ')}
                  </p>
                )}
              </>
            ) : (
              <p className="mt-1 break-words text-sm text-muted">
                Active sprint impact unavailable.
              </p>
            )}
          </section>

          <section aria-label="Feature rollup impact" className="min-w-0">
            <h5 className="break-words text-sm font-semibold">Feature rollups</h5>
            {impact.rollups.length === 0 ? (
              <p className="mt-1 break-words text-sm text-muted">No feature rollups affected.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {impact.rollups.map((rollup) => (
                  <li
                    key={`${rollup.feature}:${rollup.effect}`}
                    className="min-w-0 rounded border border-border bg-surface-muted/30 p-2 text-sm"
                  >
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <span className="min-w-0 break-words font-medium">{rollup.feature}</span>
                      <Badge tone={rollup.effect === 'removed_from_scope' ? 'warning' : 'info'}>
                        {rollup.effect}
                      </Badge>
                    </div>
                    <p className="mt-1 break-words text-xs text-muted">
                      {rollup.done}/{rollup.total} done
                      {rollup.affected_story_ids.length > 0
                        ? ` · affected: ${rollup.affected_story_ids.join(', ')}`
                        : ''}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </Card>
  );
}
