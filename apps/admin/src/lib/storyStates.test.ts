import { describe, expect, it } from 'vitest';

import {
  DONE_STATES,
  evaluateLifecycleGates,
  LIFECYCLE_V2_STATES,
  normalizeStoryState,
  STORY_STATE,
  STORY_STATES,
  TERMINAL_STATES,
  V2_STORY_STATES,
  type LifecycleGateKey,
  type LifecycleStory,
} from './storyStates';

describe('lifecycle v2 states', () => {
  it('exports the exact canonical order and terminal states', () => {
    expect(STORY_STATES).toEqual([
      STORY_STATE.BACKLOG,
      STORY_STATE.TODO,
      STORY_STATE.PENDING,
      STORY_STATE.GROOMING,
      STORY_STATE.READY,
      STORY_STATE.IN_PROGRESS,
      STORY_STATE.IN_REVIEW,
      STORY_STATE.BLOCKED,
      STORY_STATE.DONE,
      STORY_STATE.CANCELED,
      STORY_STATE.DUPLICATE,
      STORY_STATE.ARCHIVED,
    ]);
    expect(new Set(STORY_STATES).size).toBe(12);
    expect(V2_STORY_STATES).toBe(STORY_STATES);
    expect(LIFECYCLE_V2_STATES).toBe(STORY_STATES);
    expect(TERMINAL_STATES).toBe(DONE_STATES);
    expect(DONE_STATES).toEqual(
      new Set([STORY_STATE.DONE, STORY_STATE.CANCELED, STORY_STATE.DUPLICATE, STORY_STATE.ARCHIVED])
    );
  });

  it('normalizes case and surrounding whitespace, rejecting unknown or non-string states', () => {
    for (const state of STORY_STATES) {
      expect(normalizeStoryState(` \t${state.toLowerCase()}\n`)).toBe(state);
    }
    for (const value of ['unknown', '  ', 42, null, undefined]) {
      expect(normalizeStoryState(value)).toBeNull();
    }
  });
});

const passingStory = {
  state: STORY_STATE.DONE,
  parent: 'COM-7000',
  created_by: 'admin',
  description: '## 2. Acceptance Criteria\n\n- Show the lifecycle gates.',
  completed_at: '2026-12-21T00:00:00Z',
} satisfies LifecycleStory;

const gates = [
  {
    key: 'acceptance_criteria',
    label: 'Acceptance criteria present',
    fixTarget: 'acceptance_criteria',
  },
  { key: 'parent_main_story', label: 'Parent main-story assigned', fixTarget: 'parent' },
  { key: 'valid_v2_state', label: 'Valid v2 state', fixTarget: 'state' },
  { key: 'created_by', label: 'Created-by populated', fixTarget: 'created_by' },
  { key: 'pickup_timestamp', label: 'Pickup timestamp when In Review', fixTarget: 'started_at' },
  { key: 'finish_timestamp', label: 'Finish timestamp when Done', fixTarget: 'completed_at' },
] as const;

function expectGates(story: LifecycleStory | null | undefined, ...failed: LifecycleGateKey[]) {
  expect(evaluateLifecycleGates(story)).toStrictEqual(
    gates.map((gate) => ({ ...gate, passed: !failed.includes(gate.key) }))
  );
}

describe('evaluateLifecycleGates', () => {
  it('returns exactly six passing gates with the expected fields and order', () => {
    expectGates(passingStory);
  });

  it.each([
    { acceptance_criteria: '  ', description: null },
    { acceptance_criteria: [], description: null },
    { acceptance_criteria: ['', '  '], description: null },
    { description: 'Acceptance criteria mentioned in prose.' },
    { description: '## Acceptance criteria\n\n## Next section\nNot a criterion.' },
  ])('fails only the acceptance criteria gate for %j', (fields) => {
    expectGates({ ...passingStory, ...fields }, 'acceptance_criteria');
  });

  it.each([
    { acceptance_criteria: ' Show the lifecycle gates. ', description: null },
    { acceptance_criteria: [' ', 'Show the lifecycle gates.'], description: null },
    { acceptance_criteria: ' ', description: '## Acceptance criteria\r\n\r\n- Show the gates.' },
  ])('accepts criteria from %j', (fields) => {
    expectGates({ ...passingStory, ...fields });
  });

  it('accepts either parent field and rejects missing or blank values', () => {
    expectGates({ ...passingStory, parent: '  ', parent_id: ' COM-7000 ' });
    expectGates({ ...passingStory, parent: null, parent_id: '  ' }, 'parent_main_story');
  });

  it('fails only the state or created-by gate when that field is invalid', () => {
    expectGates({ ...passingStory, state: 'unknown' }, 'valid_v2_state');
    expectGates({ ...passingStory, created_by: '  ' }, 'created_by');
  });

  it('requires a pickup timestamp only in the normalized review state', () => {
    const story = { ...passingStory, state: ` ${STORY_STATE.IN_REVIEW.toLowerCase()} ` };
    const timestamp = passingStory.completed_at;
    expectGates(story, 'pickup_timestamp');
    expectGates({ ...story, started_at: timestamp });
    expectGates({ ...story, started_at: null, picked_at: timestamp });
    expectGates({ ...story, pickup_timestamp: timestamp });
    expectGates({ ...story, started_at: ' ', picked_at: timestamp }, 'pickup_timestamp');
    expectGates({ ...story, state: STORY_STATE.READY });
  });

  it('requires a finish timestamp only in the normalized done state', () => {
    const story = {
      ...passingStory,
      state: ` ${STORY_STATE.DONE.toLowerCase()} `,
      completed_at: null,
    };
    const timestamp = passingStory.completed_at;
    expectGates(story, 'finish_timestamp');
    expectGates({ ...story, completed_at: timestamp });
    expectGates({ ...story, finished_at: timestamp });
    expectGates({ ...story, finish_timestamp: timestamp });
    expectGates({ ...story, completed_at: ' ', finished_at: timestamp }, 'finish_timestamp');
    expectGates({ ...story, state: STORY_STATE.CANCELED });
  });

  it.each([null, undefined, {}])('handles absent or incomplete stories (%j)', (story) => {
    expectGates(story, 'acceptance_criteria', 'parent_main_story', 'valid_v2_state', 'created_by');
  });
});
