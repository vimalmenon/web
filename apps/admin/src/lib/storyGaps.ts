export interface StoryGaps {
  missingEpic: boolean;
  missingPriority: boolean;
  missingAcceptanceCriteria: boolean;
}

export function storyGaps(item: {
  parent?: string | null;
  priority: number | null | undefined;
  description: string | null | undefined;
}): StoryGaps {
  return {
    missingEpic: !item.parent?.trim(),
    missingPriority: item.priority === null || item.priority === undefined || item.priority === 0,
    missingAcceptanceCriteria:
      !item.description || !item.description.toLowerCase().includes('acceptance criteria'),
  };
}

export function needsAttention(gaps: StoryGaps): boolean {
  return gaps.missingEpic || gaps.missingPriority || gaps.missingAcceptanceCriteria;
}
