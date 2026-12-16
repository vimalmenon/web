import type { SharedDependency, TraceabilityEpic } from './helios';

export interface EpicInfraEpicNode {
  identifier: string;
  title: string;
  storyCount: number;
  infrastructureNames: string[];
}

export interface EpicInfraInfrastructureNode {
  name: string;
  status: string | null;
  epicIds: string[];
}

export interface EpicInfraLink {
  epicId: string;
  infrastructureName: string;
}

export interface EpicInfraGraph {
  epics: EpicInfraEpicNode[];
  infrastructure: EpicInfraInfrastructureNode[];
  links: EpicInfraLink[];
}

export function buildEpicInfraGraph(
  epics: TraceabilityEpic[],
  sharedDependencies: SharedDependency[]
): EpicInfraGraph {
  const epicMap = new Map<string, EpicInfraEpicNode>();
  const infrastructureMap = new Map<string, EpicInfraInfrastructureNode>();
  const linkSet = new Set<string>();

  for (const epic of epics) {
    epicMap.set(epic.identifier, {
      identifier: epic.identifier,
      title: epic.title,
      storyCount: epic.stories.length,
      infrastructureNames: [],
    });
  }

  for (const dependency of sharedDependencies) {
    const name = dependency.name.trim();
    if (!name) continue;

    const infrastructure = infrastructureMap.get(name) ?? { name, status: null, epicIds: [] };
    if (infrastructure.status === null && dependency.status !== null) {
      infrastructure.status = dependency.status;
    }
    infrastructureMap.set(name, infrastructure);

    for (const consumer of dependency.consumers) {
      const epic = epicMap.get(consumer.identifier) ?? {
        identifier: consumer.identifier,
        title: consumer.title ?? consumer.identifier,
        storyCount: 0,
        infrastructureNames: [],
      };
      epicMap.set(consumer.identifier, epic);
      if (!epic.infrastructureNames.includes(name)) epic.infrastructureNames.push(name);
      if (!infrastructure.epicIds.includes(consumer.identifier)) {
        infrastructure.epicIds.push(consumer.identifier);
      }
      linkSet.add(`${consumer.identifier}\u0000${name}`);
    }
  }

  const sortedEpics = [...epicMap.values()]
    .map((epic) => ({
      ...epic,
      infrastructureNames: [...epic.infrastructureNames].sort(),
    }))
    .sort((a, b) => a.identifier.localeCompare(b.identifier));
  const sortedInfrastructure = [...infrastructureMap.values()]
    .map((node) => ({ ...node, epicIds: [...node.epicIds].sort() }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const links = [...linkSet]
    .map((key) => {
      const [epicId, infrastructureName] = key.split('\u0000');
      return { epicId, infrastructureName };
    })
    .sort(
      (a, b) =>
        a.epicId.localeCompare(b.epicId) || a.infrastructureName.localeCompare(b.infrastructureName)
    );

  return { epics: sortedEpics, infrastructure: sortedInfrastructure, links };
}

export function getEpicInfrastructure(
  graph: EpicInfraGraph,
  epicId: string
): EpicInfraInfrastructureNode[] {
  if (!epicId) return [];
  const names = new Set(
    graph.links.filter((link) => link.epicId === epicId).map((link) => link.infrastructureName)
  );
  return graph.infrastructure.filter((node) => names.has(node.name));
}

export function getInfrastructureEpics(
  graph: EpicInfraGraph,
  infrastructureName: string
): EpicInfraEpicNode[] {
  if (!infrastructureName) return [];
  const epicIds = new Set(
    graph.links
      .filter((link) => link.infrastructureName === infrastructureName)
      .map((link) => link.epicId)
  );
  return graph.epics.filter((epic) => epicIds.has(epic.identifier));
}
