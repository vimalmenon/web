export interface StoryGaps {
  missingPriority: boolean;
  missingAcceptanceCriteria: boolean;
}

export function storyGaps(item: {
  priority: number | null | undefined;
  description: string | null | undefined;
}): StoryGaps {
  return {
    missingPriority: item.priority === null || item.priority === undefined || item.priority === 0,
    missingAcceptanceCriteria:
      !item.description || !item.description.toLowerCase().includes('acceptance criteria'),
  };
}

export function needsAttention(gaps: StoryGaps): boolean {
  return gaps.missingPriority || gaps.missingAcceptanceCriteria;
}
