import { DONE_STATES } from './storyStates';

export interface DependencyStoryNode {
  identifier: string;
  parent: string | null;
  state: string | null;
}

export interface DependencySummary {
  blockedBy: string[];
  blocks: string[];
  unresolvedBlockers: string[];
  crossEpicBlockedBy: string[];
  crossEpicBlocks: string[];
  status: 'blocked' | 'ready' | 'none';
}

function sameEpic(
  parent: string | null | undefined,
  otherParent: string | null | undefined
): boolean {
  const normalizedParent = parent ?? null;
  const normalizedOther = otherParent ?? null;
  // Two unparented stories are in the same bucket; a known and a missing
  // parent are treated as different epics so the relationship stays visible.
  if (normalizedParent === null && normalizedOther === null) return true;
  return normalizedParent === normalizedOther;
}

function isDone(story: DependencyStoryNode | undefined): boolean {
  return story !== undefined && DONE_STATES.has(story.state ?? '');
}

export function summarizeDependencies(
  story: DependencyStoryNode,
  blockedBy: Map<string, string[]>,
  blocks: Map<string, string[]>,
  storyById: Map<string, DependencyStoryNode>
): DependencySummary {
  const blockedByIds = blockedBy.get(story.identifier) ?? [];
  const blockIds = blocks.get(story.identifier) ?? [];
  const unresolvedBlockers = blockedByIds.filter(
    (identifier) => !isDone(storyById.get(identifier))
  );
  const isCrossEpic = (otherIdentifier: string) =>
    !sameEpic(story.parent, storyById.get(otherIdentifier)?.parent);

  const status: DependencySummary['status'] = DONE_STATES.has(story.state ?? '')
    ? 'none'
    : unresolvedBlockers.length > 0
      ? 'blocked'
      : 'ready';

  return {
    blockedBy: blockedByIds,
    blocks: blockIds,
    unresolvedBlockers,
    crossEpicBlockedBy: blockedByIds.filter(isCrossEpic),
    crossEpicBlocks: blockIds.filter(isCrossEpic),
    status,
  };
}
