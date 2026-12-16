import { describe, expect, it } from 'vitest';
import type { DependencyEdge } from './helios';
import {
  analyzeDependencyMap,
  buildDependencyChains,
  buildDependencyIndex,
  findPriorityConflicts,
  isPriorityConflict,
} from './traceabilityChains';

const edge = (source: string, target: string): DependencyEdge => ({
  source,
  target,
  cross_epic: false,
});

describe('traceability chains', () => {
  it('builds prerequisite-to-dependent chains and handles cycles', () => {
    expect(buildDependencyChains([edge('B', 'A'), edge('C', 'B')])).toEqual([['A', 'B', 'C']]);
    expect(buildDependencyChains([edge('B', 'A'), edge('A', 'B')])).toEqual([
      ['A', 'B'],
      ['B', 'A'],
    ]);
    expect(buildDependencyChains([])).toEqual([]);
  });

  it('indexes blocking directions with sorted, deduplicated values', () => {
    expect(buildDependencyIndex([edge('C', 'A'), edge('B', 'A'), edge('C', 'A')])).toEqual({
      blocks: new Map([['A', ['B', 'C']]]),
      blockedBy: new Map([
        ['B', ['A']],
        ['C', ['A']],
      ]),
    });
    expect(buildDependencyIndex([])).toEqual({ blocks: new Map(), blockedBy: new Map() });
  });

  it.each([
    [1, 3, true],
    [1, 4, true],
    [2, 4, true],
    [3, 1, false],
    [1, 1, false],
    [null, 3, false],
    [2, 0, false],
    [undefined, 4, false],
  ])('checks priority conflict (%s, %s)', (story, blocker, expected) => {
    expect(isPriorityConflict(story, blocker)).toBe(expected);
  });

  it('finds sorted, deduplicated conflicts from maps and records', () => {
    const edges = [edge('B', 'D'), edge('A', 'C'), edge('A', 'C')];
    expect(
      findPriorityConflicts(
        edges,
        new Map([
          ['A', 1],
          ['C', 3],
          ['B', 2],
          ['D', 4],
        ])
      )
    ).toEqual([
      { story: 'A', blocker: 'C', storyPriority: 1, blockerPriority: 3 },
      { story: 'B', blocker: 'D', storyPriority: 2, blockerPriority: 4 },
    ]);
    expect(findPriorityConflicts(edges, { A: 1, C: 3, B: 2, D: 4 })).toHaveLength(2);
  });

  it('analyzes chains, conflicts, and blocking indexes', () => {
    const edges = [edge('B', 'A'), edge('C', 'B'), edge('X', 'Y')];
    const analysis = analyzeDependencyMap(edges, {
      A: 1,
      B: 3,
      C: 2,
      X: 2,
      Y: 1,
    });

    expect(analysis.chains).toEqual([
      {
        identifiers: ['A', 'B', 'C'],
        conflicts: [{ story: 'C', blocker: 'B', storyPriority: 2, blockerPriority: 3 }],
      },
      { identifiers: ['Y', 'X'], conflicts: [] },
    ]);
    expect(analysis.priorityConflicts).toEqual([
      { story: 'C', blocker: 'B', storyPriority: 2, blockerPriority: 3 },
    ]);
    expect(analysis.blocks).toEqual(
      new Map([
        ['A', ['B']],
        ['B', ['C']],
        ['Y', ['X']],
      ])
    );
    expect(analysis.blockedBy).toEqual(
      new Map([
        ['B', ['A']],
        ['C', ['B']],
        ['X', ['Y']],
      ])
    );
  });

  it('returns an analysis without conflicts when priorities are valid and ordered', () => {
    const analysis = analyzeDependencyMap([edge('A', 'B')], { A: 3, B: 1 });
    expect(analysis.priorityConflicts).toEqual([]);
    expect(analysis.chains[0]?.conflicts).toEqual([]);
  });
});
