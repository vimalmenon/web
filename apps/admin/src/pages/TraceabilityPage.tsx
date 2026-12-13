import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Boxes, GitBranch, Layers3, Link2, Map as MapIcon } from 'lucide-react';
import { getTraceability } from '../lib/helios';
import type { Traceability, TraceabilityStory } from '../lib/helios';
import { buildDependencyChains } from '../lib/traceabilityChains';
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
  const chains = traceability ? buildDependencyChains(traceability.dependencies) : [];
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
          <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-5">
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
                Blocking order across stories, at a glance.
              </p>
            </div>

            {chains.length === 0 ? (
              <EmptyNote>No blocking dependencies defined.</EmptyNote>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {chains.map((chain) => (
                  <Card key={chain.join('-')}>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {chain.map((identifier, index) => (
                        <span key={identifier} className="contents">
                          {index > 0 && (
                            <span aria-hidden className="text-muted">
                              →
                            </span>
                          )}
                          <Badge tone="neutral">
                            {identifier}
                            {titles.get(identifier) && titles.get(identifier) !== identifier
                              ? ` · ${titles.get(identifier)}`
                              : ''}
                          </Badge>
                        </span>
                      ))}
                    </div>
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
                      epic.stories.map((story) => <StoryRow key={story.identifier} story={story} />)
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
                      <StoryRow key={story.identifier} story={story} />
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
  tone?: 'primary' | 'info' | 'success' | 'warning';
}) {
  const tones = {
    primary: 'bg-primary/10 text-primary',
    info: 'bg-accent/10 text-info',
    success: 'bg-success/10 text-success-dark',
    warning: 'bg-warning/10 text-warning',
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

function StoryRow({ story }: { story: TraceabilityStory }) {
  const { featureFor } = useStoryFeatures();

  return (
    <Card as="article" className="p-3">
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
              <Badge
                key={`${story.identifier}-${dependency.identifier}`}
                tone={dependency.cross_epic ? 'warning' : 'neutral'}
              >
                <span className="break-words">
                  {dependency.identifier}
                  {dependency.title ? ` · ${dependency.title}` : ''}
                </span>
                {dependency.cross_epic && <span className="ml-1">cross-epic</span>}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
