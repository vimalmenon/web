import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getReadiness, type ReadinessStory } from './helios';
import {
  derivePrerequisiteState,
  prerequisiteReason,
  usePrerequisiteReadiness,
} from './prerequisiteReadiness';

vi.mock('./helios', () => ({ getReadiness: vi.fn() }));

function makeStory(overrides: Partial<ReadinessStory> = {}): ReadinessStory {
  return {
    identifier: 'COM-1',
    title: 'Example story',
    state: null,
    priority: null,
    missing_sections: [],
    parent: null,
    epic_linked: true,
    ready: false,
    url: null,
    ...overrides,
  };
}

describe('derivePrerequisiteState', () => {
  it('returns unconfirmed when the story is undefined', () => {
    expect(derivePrerequisiteState(undefined)).toBe('unconfirmed');
  });

  it('returns ready for a ready story', () => {
    expect(derivePrerequisiteState({ ready: true } as ReadinessStory)).toBe('ready');
  });

  it('returns unmet for a story that is not ready', () => {
    expect(derivePrerequisiteState({ ready: false } as ReadinessStory)).toBe('unmet');
  });
});

describe('prerequisiteReason', () => {
  it('returns an empty string when the story is undefined', () => {
    expect(prerequisiteReason(undefined)).toBe('');
  });

  it('returns an empty string for a ready story', () => {
    expect(prerequisiteReason(makeStory({ ready: true }))).toBe('');
  });

  it('uses the failed checklist reason ahead of the missing sections', () => {
    const story = makeStory({
      missing_sections: ['Acceptance criteria'],
      checklist: [
        { key: 'description', label: 'Description', passed: false, reason: 'Missing description' },
        { key: 'estimate', label: 'Estimate', passed: true, reason: 'Estimate provided' },
      ],
    });

    expect(prerequisiteReason(story)).toBe('Missing description');
  });

  it('lists missing sections when there are no failed checklist items', () => {
    const story = makeStory({ missing_sections: ['Acceptance criteria'] });

    expect(prerequisiteReason(story)).toBe('Missing: Acceptance criteria');
  });

  it('explains when a story is not linked to an epic', () => {
    expect(prerequisiteReason(makeStory({ epic_linked: false }))).toBe('Not linked to an epic');
  });

  it('gives a generic reason when no specific reason is available', () => {
    const story = makeStory({ ready: false, checklist: [], epic_linked: true });

    expect(prerequisiteReason(story)).toBe('Not ready for pickup');
  });
});

describe('usePrerequisiteReadiness', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(cleanup);

  it('loads stories into a map keyed by identifier', async () => {
    const readyStoryA = makeStory({ identifier: 'COM-1', ready: true });
    const readyStoryB = makeStory({ identifier: 'COM-2', ready: true });
    vi.mocked(getReadiness).mockResolvedValue({
      stories: [readyStoryA, readyStoryB],
      summary: { total: 2, ready: 2, needs_work: 0 },
    });

    const { result } = renderHook(() => usePrerequisiteReadiness());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.map.size).toBe(2);
    expect(result.current.map.get('COM-1')?.identifier).toBe('COM-1');
  });

  it('finishes loading with an empty map when the request fails', async () => {
    vi.mocked(getReadiness).mockRejectedValue(new Error('boom'));

    const { result } = renderHook(() => usePrerequisiteReadiness());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.map.size).toBe(0);
  });
});
