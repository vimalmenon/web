import { describe, expect, it } from 'vitest';
import { needsAttention, storyGaps } from './storyGaps';

describe('storyGaps', () => {
  it.each([
    [null, true],
    [undefined, true],
    ['', true],
    ['   ', true],
    ['COM-1', false],
  ])('reports missingEpic for parent %j as %s', (parent, expected) => {
    expect(storyGaps({ parent, priority: 1, description: 'Acceptance Criteria' }).missingEpic).toBe(
      expected
    );
  });

  it('flags missing priorities', () => {
    expect(
      storyGaps({ priority: null, description: 'Acceptance Criteria' }).missingPriority
    ).toBeTruthy();
    expect(
      storyGaps({ priority: undefined, description: 'Acceptance Criteria' }).missingPriority
    ).toBeTruthy();
    expect(
      storyGaps({ priority: 0, description: 'Acceptance Criteria' }).missingPriority
    ).toBeTruthy();

    for (const priority of [1, 2, 3, 4]) {
      expect(
        storyGaps({ priority, description: 'Acceptance Criteria' }).missingPriority
      ).toBeFalsy();
    }
  });

  it('flags missing acceptance criteria', () => {
    expect(storyGaps({ priority: 1, description: null }).missingAcceptanceCriteria).toBeTruthy();
    expect(storyGaps({ priority: 1, description: '' }).missingAcceptanceCriteria).toBeTruthy();
    expect(
      storyGaps({ priority: 1, description: 'no criteria here' }).missingAcceptanceCriteria
    ).toBeTruthy();
    expect(
      storyGaps({ priority: 1, description: '## 2. Acceptance Criteria: ...' })
        .missingAcceptanceCriteria
    ).toBeFalsy();
    expect(
      storyGaps({ priority: 1, description: 'aCcEpTaNcE cRiTeRiA' }).missingAcceptanceCriteria
    ).toBeFalsy();
  });

  it('needsAttention is true when any gap is present', () => {
    expect(
      needsAttention({
        missingEpic: true,
        missingPriority: false,
        missingAcceptanceCriteria: false,
      })
    ).toBeTruthy();
    expect(
      needsAttention({
        missingEpic: false,
        missingPriority: true,
        missingAcceptanceCriteria: false,
      })
    ).toBeTruthy();
    expect(
      needsAttention({
        missingEpic: false,
        missingPriority: false,
        missingAcceptanceCriteria: true,
      })
    ).toBeTruthy();
  });

  it('needsAttention is true for a missing-epic-only story', () => {
    expect(
      needsAttention(
        storyGaps({ parent: null, priority: 2, description: '## Acceptance Criteria' })
      )
    ).toBeTruthy();
  });

  it('needsAttention returns false when no gaps are present', () => {
    expect(
      needsAttention({
        missingEpic: false,
        missingPriority: false,
        missingAcceptanceCriteria: false,
      })
    ).toBeFalsy();
  });
});
