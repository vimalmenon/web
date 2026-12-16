import { useEffect, useState } from 'react';
import { getReadiness, type ReadinessStory } from './helios';

export type PrerequisiteState = 'ready' | 'unmet' | 'unconfirmed';

export function derivePrerequisiteState(story?: ReadinessStory): PrerequisiteState {
  if (!story) return 'unconfirmed';
  return story.ready === true ? 'ready' : 'unmet';
}

export function prerequisiteReason(story?: ReadinessStory): string {
  if (!story || derivePrerequisiteState(story) !== 'unmet') return '';

  const reasons = story.checklist
    ?.filter(({ passed, reason }) => passed === false && reason.trim())
    .map(({ reason }) => reason)
    .join('; ');

  if (reasons) return reasons;
  if (story.missing_sections.length) return `Missing: ${story.missing_sections.join(', ')}`;
  if (story.epic_linked === false) return 'Not linked to an epic';
  return 'Not ready for pickup';
}

export function usePrerequisiteReadiness(): { map: Map<string, ReadinessStory>; loading: boolean } {
  const [map, setMap] = useState(() => new Map<string, ReadinessStory>());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadReadiness() {
      try {
        const { stories } = await getReadiness();
        if (!cancelled) setMap(new Map(stories.map((story) => [story.identifier, story])));
      } catch (error) {
        if (!cancelled) console.warn('Could not load prerequisite readiness', error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadReadiness();

    return () => {
      cancelled = true;
    };
  }, []);

  return { map, loading };
}
