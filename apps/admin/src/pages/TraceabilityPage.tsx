import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Boxes, GitBranch, Layers3, Link2, Map as MapIcon } from 'lucide-react';
import { getTraceability } from '../lib/helios';
import type { Traceability, TraceabilityStory } from '../lib/helios';
import { analyzeDependencyMap } from '../lib/traceabilityChains';
import { Badge, Card, EmptyNote, ErrorNote, PageHeader, PONav, Skeleton } from '../components/ui';
import { PRIORITY_TONE, STATE_TONE, priorityLabel } from '../lib/po';
import { useStoryFeatures } from '../lib/storyFeatures';

export default function TraceabilityPage() {
  const [traceability, setTraceability] = useState<Traceability | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      setTraceability(await getTraceability());
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const stories = traceability
    ? [...traceability.epics.flatMap((epic) => epic.stories), ...traceability.orphans]
    : [];
  const priorityMap = useMemo(
    () => new Map(stories.map((story) => [story.identifier, story.priority] as const)),
    [stories]
  );
  const analysis = useMemo(
    () =>
      traceability
        ? analyzeDependencyMap(traceability.dependencies, priorityMap)
        : { chains: [], blocks: new Map(), blockedBy: new Map(), priorityConflicts: [] },
    [priorityMap, traceability]
  );
  const conflictIdentifiers = useMemo(
    () =>
      new Set(analysis.priorityConflicts.flatMap((conflict) => [conflict.story, conflict.blocker])),
    [analysis.priorityConflicts]
  );
  const titles = new Map<string, string | null>();
  if (traceability) {
    for (const epic of traceability.epics) {
      titles.set(epic.identifier, epic.title);
      for (const story of epic.stories) titles.set(story.identifier, story.title);
    }
    for (const story of traceability.orphans) titles.set(story.identifier, story.title);
  }

  return (
    <div className="mx-auto w-full">
      <PONav />
      <PageHeader
        title="Traceability"
        description="See how stories map to epics, blockers, and shared infrastructure."
      />

      {loading && !traceability ? (
        <Card className="mt-6">
          <Skeleton rows={8} />
        </Card>
      ) : error ? (
        <ErrorNote onRetry={() => void refresh()}>
          Could not reach the product-owner backend.
        </ErrorNote>
      ) : !traceability ? (
        <div className="mt-6">
          <EmptyNote>No traceability data is available.</EmptyNote>
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            <SummaryCard label="Epics" value={traceability.epics.length} icon={MapIcon} />
            <SummaryCard label="Stories" value={stories.length} icon={Layers3} />
            <SummaryCard
              label="Dependencies"
              value={traceability.dependencies.length}
              icon={Link2}
              tone="info"
            />
            <SummaryCard
              label="Cross-epic"
              value={traceability.dependencies.filter((edge) => edge.cross_epic).length}
              icon={GitBranch}
              tone="warning"
            />
            <SummaryCard
              label="Shared infra"
              value={traceability.shared_dependencies.length}
              icon={Boxes}
              tone="success"
            />
            <SummaryCard
              label="Priority conflicts"
              value={analysis.priorityConflicts.length}
              icon={AlertTriangle}
              tone="danger"
            />
          </div>

          <section className="mt-6">
            <div className="mb-3">
              <h2 className="text-sm font-semibold text-foreground">
                Shared infrastructure dependencies
              </h2>
              <p className="mt-0.5 text-xs text-muted">The COM-172 dependency map.</p>
            </div>

            {traceability.shared_dependencies.length === 0 ? (
              <EmptyNote>No shared infrastructure dependencies.</EmptyNote>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {traceability.shared_dependencies.map((dependency) => (
                  <Card key={dependency.name}>
                    <h3 className="break-words text-sm font-semibold text-foreground">
                      {dependency.name}
                    </h3>
                    {dependency.status && (
                      <p className="mt-1 break-words text-xs text-muted">{dependency.status}</p>
                    )}
                    {dependency.consumers.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {dependency.consumers.map((consumer) => (
                          <Badge key={consumer.identifier} tone="info">
                            {consumer.identifier}
                            {consumer.title ? ` · ${consumer.title}` : ''}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-3 text-xs text-muted">No consuming epics.</p>
                    )}
                  </Card>
                ))}
              </div>
            )}
          </section>

          <section className="mt-6">
            <div className="mb-3">
              <h2 className="text-sm font-semibold text-foreground">Dependency sequencing</h2>
              <p className="mt-0.5 text-xs text-muted">
                Sequencing, blocking, and priority conflicts across stories.
              </p>
            </div>

            {analysis.priorityConflicts.length > 0 && (
              <div
                role="status"
                className="mb-3 flex flex-wrap items-center gap-2 rounded border border-danger/30 bg-danger/5 p-3"
              >
                <AlertTriangle aria-hidden className="h-4 w-4 shrink-0 text-danger" />
                <Badge tone="danger" size="md">
                  {analysis.priorityConflicts.length} priority conflict
                  {analysis.priorityConflicts.length === 1 ? '' : 's'}
                </Badge>
                <span className="text-sm text-danger">
                  Higher-priority stories are blocked by lower-priority stories — review the
                  sequencing below.
                </span>
              </div>
            )}

            {analysis.chains.length === 0 ? (
              <EmptyNote>No blocking dependencies defined.</EmptyNote>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {analysis.chains.map((chain, chainIndex) => (
                  <Card
                    key={chain.identifiers.join('-')}
                    className={`min-w-0 ${
                      chain.conflicts.length > 0 ? 'border-danger/50 bg-danger/5' : ''
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-foreground">
                        Dependency chain {chainIndex + 1}
                      </h3>
                      {chain.conflicts.length > 0 && (
                        <Badge tone="danger" size="md">
                          <AlertTriangle aria-hidden className="mr-1 h-3.5 w-3.5" />
                          Priority conflict
                        </Badge>
                      )}
                    </div>
                    <div
                      aria-label={`Sequencing chain ${chainIndex + 1}`}
                      className="mt-3 flex min-w-0 flex-wrap items-start gap-1.5"
                    >
                      {chain.identifiers.map((identifier, index) => {
                        const story = stories.find((item) => item.identifier === identifier);
                        const priority = story?.priority;
                        const blocked = analysis.blockedBy.get(identifier) ?? [];
                        const blocking = analysis.blocks.get(identifier) ?? [];
                        return (
                          <span
                            key={identifier}
                            className={`flex min-w-0 flex-wrap items-center gap-1.5 ${
                              conflictIdentifiers.has(identifier)
                                ? 'rounded border border-danger/50 p-1'
                                : ''
                            }`}
                          >
                            {index > 0 && (
                              <span aria-hidden className="text-muted">
                                →
                              </span>
                            )}
                            <span className="block min-w-0 max-w-full break-words whitespace-normal rounded-full border border-border bg-surface px-2 py-0.5 text-sm font-medium text-muted">
                              {identifier}
                              {titles.get(identifier) && titles.get(identifier) !== identifier
                                ? ` · ${titles.get(identifier)}`
                                : ''}
                            </span>
                            <Badge tone="primary" size="md">
                              Step {index + 1}
                            </Badge>
                            {blocked.length > 0 && (
                              <Badge tone="warning" size="md" className="break-words">
                                Blocked by {blocked.join(', ')}
                              </Badge>
                            )}
                            {blocking.length > 0 && (
                              <Badge tone="info" size="md" className="break-words">
                                Blocks {blocking.join(', ')}
                              </Badge>
                            )}
                            {priority !== null && priority !== undefined && (
                              <Badge tone={PRIORITY_TONE[priority] ?? 'neutral'} size="md">
                                {priorityLabel(priority)}
                              </Badge>
                            )}
                          </span>
                        );
                      })}
                    </div>
                    {chain.conflicts.length > 0 && (
                      <div className="mt-3 space-y-1.5">
                        {chain.conflicts.map((conflict) => (
                          <p
                            key={`${conflict.story}-${conflict.blocker}`}
                            className="break-words text-sm text-danger"
                          >
                            <AlertTriangle aria-hidden className="mr-1 inline h-3.5 w-3.5" />
                            Priority conflict: {conflict.story} (
                            {priorityLabel(conflict.storyPriority)}){' is blocked by '}
                            {conflict.blocker} ({priorityLabel(conflict.blockerPriority)}) —
                            lower-priority blocker.
                          </p>
                        ))}
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            )}
          </section>

          <section className="mt-6">
            <div className="mb-3">
              <h2 className="text-sm font-semibold text-foreground">Epics &amp; stories</h2>
              <p className="mt-0.5 text-xs text-muted">
                Story ownership and blocker relationships.
              </p>
            </div>

            <div className="grid gap-3 lg:grid-cols-2">
              {traceability.epics.map((epic) => (
                <Card key={epic.identifier} as="article" className="p-0">
                  <div className="border-b border-border p-4">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                          {epic.identifier}
                        </p>
                        <h3 className="mt-0.5 break-words text-sm font-semibold text-foreground">
                          {epic.title}
                        </h3>
                      </div>
                      <Badge tone="neutral">
                        {epic.stories.length} {epic.stories.length === 1 ? 'story' : 'stories'}
                      </Badge>
                    </div>
                  </div>
                  <div className="space-y-2 p-3">
                    {epic.stories.length === 0 ? (
                      <p className="py-2 text-xs text-muted">No stories linked.</p>
                    ) : (
                      epic.stories.map((story) => (
                        <StoryRow
                          key={story.identifier}
                          story={story}
                          blockedBy={analysis.blockedBy}
                          blocks={analysis.blocks}
                          conflictIdentifiers={conflictIdentifiers}
                        />
                      ))
                    )}
                  </div>
                </Card>
              ))}

              {traceability.orphans.length > 0 && (
                <Card className="border-warning/40 bg-warning/5 lg:col-span-2">
                  <div className="flex items-start gap-2">
                    <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-foreground">Needs an epic</h3>
                      <p className="text-xs text-muted">
                        {traceability.orphans.length}{' '}
                        {traceability.orphans.length === 1
                          ? 'story is unparented.'
                          : 'stories are unparented.'}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 grid gap-2 md:grid-cols-2">
                    {traceability.orphans.map((story) => (
                      <StoryRow
                        key={story.identifier}
                        story={story}
                        blockedBy={analysis.blockedBy}
                        blocks={analysis.blocks}
                        conflictIdentifiers={conflictIdentifiers}
                      />
                    ))}
                  </div>
                </Card>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  icon: Icon,
  tone = 'primary',
}: {
  label: string;
  value: number;
  icon: typeof MapIcon;
  tone?: 'primary' | 'info' | 'success' | 'warning' | 'danger';
}) {
  const tones = {
    primary: 'bg-primary/10 text-primary',
    info: 'bg-accent/10 text-info',
    success: 'bg-success/10 text-success-dark',
    warning: 'bg-warning/10 text-warning',
    danger: 'bg-danger/10 text-danger',
  };

  return (
    <Card className="flex items-center gap-3 p-3">
      <span className={`rounded-lg p-2 ${tones[tone]}`}>
        <Icon aria-hidden className="h-4 w-4" />
      </span>
      <div>
        <p className="text-xl font-bold leading-none text-foreground">{value}</p>
        <p className="mt-1 text-[11px] text-muted">{label}</p>
      </div>
    </Card>
  );
}

function StoryRow({
  story,
  blockedBy = new Map(),
  blocks = new Map(),
  conflictIdentifiers = new Set(),
}: {
  story: TraceabilityStory;
  blockedBy?: Map<string, string[]>;
  blocks?: Map<string, string[]>;
  conflictIdentifiers?: Set<string>;
}) {
  const { featureFor } = useStoryFeatures();
  const blocked = blockedBy.get(story.identifier) ?? [];
  const blocking = blocks.get(story.identifier) ?? [];
  const hasConflict = conflictIdentifiers.has(story.identifier);

  return (
    <Card as="article" className={`p-3 ${hasConflict ? 'border-danger/40 bg-danger/5' : ''}`}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold text-muted">{story.identifier}</p>
          <h4 className="mt-0.5 break-words text-sm font-medium leading-snug text-foreground">
            {story.title}
          </h4>
          <div className="mt-1 flex flex-wrap items-center gap-1">
            <Badge tone={featureFor(story.identifier) ? 'primary' : 'neutral'} className="text-sm">
              {featureFor(story.identifier) ?? 'Uncategorised'}
            </Badge>
            {blocked.length > 0 && (
              <Badge tone="warning" size="md">
                Blocked by {blocked.length}
              </Badge>
            )}
            {blocking.length > 0 && (
              <Badge tone="info" size="md">
                Blocks {blocking.length}
              </Badge>
            )}
            {hasConflict && (
              <Badge tone="danger" size="md">
                Priority conflict
              </Badge>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-1">
          {story.priority !== null && (
            <Badge tone={PRIORITY_TONE[story.priority] ?? 'neutral'}>
              {priorityLabel(story.priority)}
            </Badge>
          )}
          {story.state && <Badge tone={STATE_TONE[story.state] ?? 'neutral'}>{story.state}</Badge>}
        </div>
      </div>

      {story.labels.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {story.labels.map((label) => (
            <Badge key={label} className="px-1.5 py-0 text-[10px]">
              {label}
            </Badge>
          ))}
        </div>
      )}

      {story.dependencies.length > 0 && (
        <div className="mt-3 border-t border-border pt-2">
          <p className="mb-1.5 text-[11px] font-semibold text-muted">Depends on</p>
          <div className="flex flex-wrap gap-1.5">
            {story.dependencies.map((dependency) => (
              <span
                key={`${story.identifier}-${dependency.identifier}`}
                className={`block min-w-0 max-w-full break-words whitespace-normal rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                  dependency.cross_epic
                    ? 'border-warning/40 bg-warning/5 text-warning'
                    : 'border-border text-muted'
                }`}
              >
                {dependency.identifier}
                {dependency.title ? ` · ${dependency.title}` : ''}
                {dependency.cross_epic && <span className="ml-1">cross-epic</span>}
              </span>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
