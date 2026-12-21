import { describe, expect, it } from 'vitest';
import { summarizeDependencies, type DependencyStoryNode } from './dependencyReadiness';

function node(identifier: string, parent: string | null, state = 'Todo'): DependencyStoryNode {
  return { identifier, parent, state };
}

function index(...nodes: DependencyStoryNode[]) {
  return new Map(nodes.map((item) => [item.identifier, item]));
}

describe('summarizeDependencies', () => {
  it('marks a story without dependencies as ready', () => {
    const story = node('COM-1', 'EPIC-1');

    expect(summarizeDependencies(story, new Map(), new Map(), index(story))).toEqual({
      blockedBy: [],
      blocks: [],
      unresolvedBlockers: [],
      crossEpicBlockedBy: [],
      crossEpicBlocks: [],
      status: 'ready',
    });
  });

  it('marks a story with an unresolved blocker as blocked', () => {
    const story = node('COM-2', 'EPIC-2');
    const blocker = node('COM-1', 'EPIC-2', 'In Progress');

    const summary = summarizeDependencies(
      story,
      new Map([['COM-2', ['COM-1']]]),
      new Map([['COM-1', ['COM-2']]]),
      index(story, blocker)
    );

    expect(summary.status).toBe('blocked');
    expect(summary.unresolvedBlockers).toEqual(['COM-1']);
    expect(summary.blockedBy).toEqual(['COM-1']);
    expect(summary.blocks).toEqual([]);
  });

  it('marks a story as ready when all blockers are done', () => {
    const story = node('COM-2', 'EPIC-2');
    const blocker = node('COM-1', 'EPIC-2', 'Done');

    const summary = summarizeDependencies(
      story,
      new Map([['COM-2', ['COM-1']]]),
      new Map(),
      index(story, blocker)
    );

    expect(summary.status).toBe('ready');
    expect(summary.unresolvedBlockers).toEqual([]);
    expect(summary.blockedBy).toEqual(['COM-1']);
  });

  it('treats a missing blocker as unresolved', () => {
    const story = node('COM-2', 'EPIC-2');

    const summary = summarizeDependencies(
      story,
      new Map([['COM-2', ['COM-MISSING']]]),
      new Map(),
      index(story)
    );

    expect(summary.status).toBe('blocked');
    expect(summary.unresolvedBlockers).toEqual(['COM-MISSING']);
  });

  it('surfaces cross-epic dependencies in both directions', () => {
    const parent = node('COM-234', 'EPIC-A');
    const first = node('COM-127', 'EPIC-B');
    const second = node('COM-128', 'EPIC-B');
    const third = node('COM-129', 'EPIC-C');
    const blockedBy = new Map([
      ['COM-127', ['COM-234']],
      ['COM-128', ['COM-234']],
      ['COM-129', ['COM-234']],
    ]);
    const blocks = new Map([['COM-234', ['COM-127', 'COM-128', 'COM-129']]]);
    const stories = index(parent, first, second, third);

    const parentSummary = summarizeDependencies(parent, blockedBy, blocks, stories);
    expect(parentSummary.status).toBe('ready');
    expect(parentSummary.crossEpicBlocks).toEqual(['COM-127', 'COM-128', 'COM-129']);

    for (const story of [first, second, third]) {
      const summary = summarizeDependencies(story, blockedBy, blocks, stories);
      expect(summary.status).toBe('blocked');
      expect(summary.crossEpicBlockedBy).toEqual(['COM-234']);
    }
  });

  it('does not flag same-epic or both-unparented dependencies as cross-epic', () => {
    const sameEpicStory = node('COM-2', 'EPIC-A');
    const sameEpicBlocker = node('COM-1', 'EPIC-A', 'Done');
    const orphan = node('COM-4', null);
    const orphanBlocker = node('COM-3', null, 'Done');
    const stories = index(sameEpicStory, sameEpicBlocker, orphan, orphanBlocker);

    expect(
      summarizeDependencies(sameEpicStory, new Map([['COM-2', ['COM-1']]]), new Map(), stories)
        .crossEpicBlockedBy
    ).toEqual([]);
    expect(
      summarizeDependencies(orphan, new Map([['COM-4', ['COM-3']]]), new Map(), stories)
        .crossEpicBlockedBy
    ).toEqual([]);
  });

  it('treats known and missing parents as cross-epic', () => {
    const story = node('COM-2', 'EPIC-A');
    const unknownBlocker = node('COM-1', null, 'Done');

    const summary = summarizeDependencies(
      story,
      new Map([['COM-2', ['COM-1']]]),
      new Map(),
      index(story)
    );

    expect(summary.crossEpicBlockedBy).toEqual(['COM-1']);
    expect(summary.status).toBe('blocked');
    expect(
      summarizeDependencies(
        story,
        new Map([['COM-2', ['COM-1']]]),
        new Map(),
        index(story, unknownBlocker)
      ).crossEpicBlockedBy
    ).toEqual(['COM-1']);
  });

  it('sets status none for terminal stories while retaining edges', () => {
    const story = node('COM-2', 'EPIC-A', 'Done');
    const blocker = node('COM-1', 'EPIC-B', 'Done');

    const summary = summarizeDependencies(
      story,
      new Map([['COM-2', ['COM-1']]]),
      new Map([['COM-2', ['COM-9']]]),
      index(story, blocker)
    );

    expect(summary.status).toBe('none');
    expect(summary.blockedBy).toEqual(['COM-1']);
    expect(summary.blocks).toEqual(['COM-9']);
  });
});
