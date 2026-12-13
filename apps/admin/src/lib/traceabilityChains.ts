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
