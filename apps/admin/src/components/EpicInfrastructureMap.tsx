import { useMemo, useState } from 'react';
import { Link2 } from 'lucide-react';
import type { SharedDependency, TraceabilityEpic } from '../lib/helios';
import {
  buildEpicInfraGraph,
  getEpicInfrastructure,
  getInfrastructureEpics,
} from '../lib/epicInfraMap';
import { Badge, Button, Card, EmptyNote } from './ui';

export default function EpicInfrastructureMap({
  epics,
  sharedDependencies,
}: {
  epics: TraceabilityEpic[];
  sharedDependencies: SharedDependency[];
}) {
  const graph = useMemo(
    () => buildEpicInfraGraph(epics, sharedDependencies),
    [epics, sharedDependencies]
  );
  const [selectedEpic, setSelectedEpic] = useState<string | null>(null);
  const selectedNode = selectedEpic
    ? graph.epics.find((epic) => epic.identifier === selectedEpic)
    : undefined;
  const visibleEpics = selectedEpic
    ? graph.epics.filter((epic) => epic.identifier === selectedEpic)
    : graph.epics;
  const visibleInfrastructure = selectedEpic
    ? getEpicInfrastructure(graph, selectedEpic)
    : graph.infrastructure;
  const infrastructureByName = new Map(graph.infrastructure.map((node) => [node.name, node]));
  const linked = selectedEpic ? getEpicInfrastructure(graph, selectedEpic) : [];
  const otherConsumersCount = selectedEpic
    ? new Set(linked.flatMap((node) => node.epicIds).filter((epicId) => epicId !== selectedEpic))
        .size
    : 0;

  return (
    <section aria-labelledby="epic-infra-map-heading" className="mt-6 min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="epic-infra-map-heading" className="text-sm font-semibold text-foreground">
            Epic-to-infrastructure dependency map
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Select an epic to see its linked shared infrastructure and cross-system impact before
            committing work.
          </p>
        </div>
        <div className="flex max-w-full flex-wrap gap-1.5" aria-label="Dependency map summary">
          <Badge>
            {graph.epics.length} epic{graph.epics.length === 1 ? '' : 's'}
          </Badge>
          <Badge>{graph.infrastructure.length} infrastructure</Badge>
          <Badge>
            {graph.links.length} link{graph.links.length === 1 ? '' : 's'}
          </Badge>
        </div>
      </div>

      {graph.epics.length === 0 && graph.infrastructure.length === 0 ? (
        <div className="mt-3">
          <EmptyNote>No epics or shared infrastructure to map.</EmptyNote>
        </div>
      ) : (
        <>
          <div
            role="group"
            aria-label="Filter dependency map by epic"
            className="mt-3 flex flex-wrap items-center gap-2"
          >
            <Button
              variant={selectedEpic === null ? 'primary' : 'outline'}
              aria-pressed={selectedEpic === null}
              className="w-full justify-start whitespace-normal break-words text-left sm:w-auto"
              onClick={() => setSelectedEpic(null)}
            >
              All epics
            </Button>
            {graph.epics.map((epic) => (
              <Button
                key={epic.identifier}
                variant={selectedEpic === epic.identifier ? 'primary' : 'outline'}
                aria-pressed={selectedEpic === epic.identifier}
                aria-label={`${epic.identifier} · ${epic.title}`}
                className="w-full justify-start whitespace-normal break-words text-left sm:w-auto"
                onClick={() => setSelectedEpic(epic.identifier)}
              >
                <span className="break-words">
                  {epic.identifier} · {epic.title}
                </span>
              </Button>
            ))}
          </div>

          {selectedEpic && selectedNode ? (
            <Card className="mt-3 min-w-0 border-primary/40 bg-primary/5" aria-live="polite">
              <h3 className="text-sm font-semibold text-foreground">Cross-system impact</h3>
              <p className="mt-1 break-words text-sm text-foreground">
                {selectedNode.identifier} · {selectedNode.title}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge tone="primary">{linked.length} linked infrastructure</Badge>
                <Badge>
                  {selectedNode.storyCount} {plural(selectedNode.storyCount, 'story', 'stories')}
                </Badge>
                <Badge>
                  {otherConsumersCount}{' '}
                  {plural(otherConsumersCount, 'other consuming epic', 'other consuming epics')}
                </Badge>
              </div>
              <p className="mt-2 break-words text-sm text-muted">
                {linked.length > 0
                  ? `Committing work on ${selectedNode.identifier} touches ${linked.length} shared infrastructure ${linked.length === 1 ? 'dependency' : 'dependencies'}: ${linked.map((node) => node.name).join(', ')}.${otherConsumersCount > 0 ? ` Those dependencies are also consumed by ${otherConsumersCount} other epic${otherConsumersCount === 1 ? '' : 's'}.` : ' No other epics consume those dependencies.'}`
                  : `No shared infrastructure links are recorded for ${selectedNode.identifier}. Review the dependency map before committing work.`}
              </p>
            </Card>
          ) : (
            <p className="mt-3 text-sm text-muted">
              Select an epic above to highlight its linked infrastructure and cross-system impact.
            </p>
          )}

          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-foreground">Epics</h3>
              {visibleEpics.length === 0 ? (
                <div className="mt-2">
                  <EmptyNote>No epics available.</EmptyNote>
                </div>
              ) : (
                <ul className="mt-2 space-y-2">
                  {visibleEpics.map((epic) => (
                    <li key={epic.identifier}>
                      <Card
                        as="article"
                        className={`min-w-0 ${selectedEpic === epic.identifier ? 'border-primary/50 bg-primary/5' : ''}`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <h4 className="min-w-0 break-words text-sm font-semibold text-foreground">
                            {epic.identifier} · {epic.title}
                          </h4>
                          <div className="flex flex-wrap gap-1.5">
                            {selectedEpic === epic.identifier && (
                              <Badge tone="primary">Selected epic</Badge>
                            )}
                            <Badge>
                              {epic.storyCount} {plural(epic.storyCount, 'story', 'stories')}
                            </Badge>
                            <Badge>{epic.infrastructureNames.length} infrastructure</Badge>
                          </div>
                        </div>
                        {epic.infrastructureNames.length === 0 ? (
                          <p className="mt-2 text-sm text-muted">
                            No shared infrastructure linked.
                          </p>
                        ) : (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {epic.infrastructureNames.map((name) => {
                              const node = infrastructureByName.get(name);
                              return (
                                <span
                                  key={name}
                                  className="inline-flex min-w-0 max-w-full flex-wrap items-center gap-1 rounded-full border border-border bg-surface px-2 py-0.5 text-sm text-muted"
                                >
                                  <Link2 aria-hidden className="h-3.5 w-3.5 shrink-0" />
                                  <span className="break-words">{name}</span>
                                  {node?.status && (
                                    <Badge tone={statusTone(node.status)}>{node.status}</Badge>
                                  )}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </Card>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-foreground">Shared infrastructure</h3>
              {visibleInfrastructure.length === 0 ? (
                <div className="mt-2">
                  <EmptyNote>
                    {selectedEpic
                      ? `No shared infrastructure links for ${selectedEpic}.`
                      : 'No shared infrastructure dependencies.'}
                  </EmptyNote>
                </div>
              ) : (
                <ul className="mt-2 space-y-2">
                  {visibleInfrastructure.map((node) => {
                    const consumers = getInfrastructureEpics(graph, node.name);
                    return (
                      <li key={node.name}>
                        <Card
                          as="article"
                          className={`min-w-0 ${selectedEpic && node.epicIds.includes(selectedEpic) ? 'border-primary/50 bg-primary/5' : ''}`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <h4 className="min-w-0 break-words text-sm font-semibold text-foreground">
                              {node.name}
                            </h4>
                            <div className="flex flex-wrap gap-1.5">
                              {node.status && (
                                <Badge tone={statusTone(node.status)}>{node.status}</Badge>
                              )}
                              <Badge>
                                {node.epicIds.length} consuming epic
                                {node.epicIds.length === 1 ? '' : 's'}
                              </Badge>
                              {selectedEpic && node.epicIds.includes(selectedEpic) && (
                                <Badge tone="primary">Linked to {selectedEpic}</Badge>
                              )}
                            </div>
                          </div>
                          {node.epicIds.length === 0 ? (
                            <p className="mt-2 text-sm text-muted">No consuming epics.</p>
                          ) : (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {consumers.map((epic) => (
                                <span
                                  key={epic.identifier}
                                  className="inline-flex min-w-0 max-w-full flex-wrap items-center gap-1 rounded-full border border-border bg-surface px-2 py-0.5 text-sm text-muted"
                                >
                                  <Link2 aria-hidden className="h-3.5 w-3.5 shrink-0" />
                                  <span className="break-words">
                                    {epic.identifier} · {epic.title}
                                  </span>
                                </span>
                              ))}
                            </div>
                          )}
                        </Card>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function plural(count: number, singular: string, pluralForm = `${singular}s`) {
  return count === 1 ? singular : pluralForm;
}

function statusTone(status: string): 'success' | 'warning' | 'neutral' {
  const normalized = status.toLowerCase();
  if (
    normalized.includes('active') ||
    normalized.includes('healthy') ||
    normalized.includes('ok')
  ) {
    return 'success';
  }
  if (normalized.includes('degraded') || normalized.includes('stale')) return 'warning';
  return 'neutral';
}
