import type { DependencyEdge } from './helios';

export function buildDependencyChains(edges: DependencyEdge[]): string[][] {
  const blocks = new Map<string, string[]>();
  const blockedBy = new Set<string>();

  for (const edge of edges) {
    const sources = blocks.get(edge.target) ?? [];
    sources.push(edge.source);
    blocks.set(edge.target, sources);
    blockedBy.add(edge.source);
  }

  const roots = [...blocks.keys()].filter((target) => !blockedBy.has(target));
  const starts = roots.length > 0 ? roots : [...blocks.keys()];
  const chains: string[][] = [];

  const walk = (identifier: string, chain: string[], visited: Set<string>) => {
    if (visited.has(identifier)) {
      chains.push(chain);
      return;
    }

    const nextChain = [...chain, identifier];
    const nextVisited = new Set(visited).add(identifier);
    const next = blocks.get(identifier) ?? [];

    if (next.length === 0) {
      chains.push(nextChain);
      return;
    }

    for (const source of next) {
      walk(source, nextChain, nextVisited);
    }
  };

  for (const root of starts) {
    walk(root, [], new Set());
  }

  return chains.sort((a, b) => a[0].localeCompare(b[0]));
}

export interface PriorityConflict {
  story: string;
  blocker: string;
  storyPriority: number;
  blockerPriority: number;
}

export interface DependencyIndex {
  blocks: Map<string, string[]>;
  blockedBy: Map<string, string[]>;
}

export function buildDependencyIndex(edges: DependencyEdge[]): DependencyIndex {
  const blocks = new Map<string, Set<string>>();
  const blockedBy = new Map<string, Set<string>>();

  for (const edge of edges) {
    const blocking = blocks.get(edge.target) ?? new Set<string>();
    blocking.add(edge.source);
    blocks.set(edge.target, blocking);

    const blocked = blockedBy.get(edge.source) ?? new Set<string>();
    blocked.add(edge.target);
    blockedBy.set(edge.source, blocked);
  }

  const sortMap = (source: Map<string, Set<string>>) =>
    new Map(
      [...source.entries()].map(([identifier, related]) => [identifier, [...related].sort()])
    );

  return { blocks: sortMap(blocks), blockedBy: sortMap(blockedBy) };
}

export function isPriorityConflict(
  storyPriority: number | null | undefined,
  blockerPriority: number | null | undefined
): boolean {
  return (
    storyPriority !== null &&
    storyPriority !== undefined &&
    storyPriority >= 1 &&
    storyPriority <= 4 &&
    blockerPriority !== null &&
    blockerPriority !== undefined &&
    blockerPriority >= 1 &&
    blockerPriority <= 4 &&
    blockerPriority > storyPriority
  );
}

type PriorityLookup =
  Map<string, number | null | undefined> | Record<string, number | null | undefined>;

function priorityFor(priorities: PriorityLookup, identifier: string): number | null | undefined {
  return priorities instanceof Map ? priorities.get(identifier) : priorities[identifier];
}

export function findPriorityConflicts(
  edges: DependencyEdge[],
  priorities: PriorityLookup
): PriorityConflict[] {
  const conflicts = new Map<string, PriorityConflict>();

  for (const edge of edges) {
    const storyPriority = priorityFor(priorities, edge.source);
    const blockerPriority = priorityFor(priorities, edge.target);
    if (!isPriorityConflict(storyPriority, blockerPriority)) continue;

    const conflict = {
      story: edge.source,
      blocker: edge.target,
      storyPriority: storyPriority as number,
      blockerPriority: blockerPriority as number,
    };
    conflicts.set(`${conflict.story}\u0000${conflict.blocker}`, conflict);
  }

  return [...conflicts.values()].sort(
    (a, b) => a.story.localeCompare(b.story) || a.blocker.localeCompare(b.blocker)
  );
}

export interface DependencyMapChain {
  identifiers: string[];
  conflicts: PriorityConflict[];
}

export interface DependencyMapAnalysis {
  chains: DependencyMapChain[];
  blocks: Map<string, string[]>;
  blockedBy: Map<string, string[]>;
  priorityConflicts: PriorityConflict[];
}

export function analyzeDependencyMap(
  edges: DependencyEdge[],
  priorities: PriorityLookup
): DependencyMapAnalysis {
  const priorityConflicts = findPriorityConflicts(edges, priorities);
  const chains = buildDependencyChains(edges).map((identifiers) => ({
    identifiers,
    conflicts: priorityConflicts.filter(
      (conflict) => identifiers.includes(conflict.story) && identifiers.includes(conflict.blocker)
    ),
  }));
  const { blocks, blockedBy } = buildDependencyIndex(edges);

  return { chains, blocks, blockedBy, priorityConflicts };
}
