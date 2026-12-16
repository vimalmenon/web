import { describe, expect, it } from 'vitest';
import {
  findVaguePhrases,
  lintStoryDraft,
  normalizeSectionName,
  parseStorySections,
  TEMPLATE_GUIDANCE_URL,
} from './storyLinter';

const conformantDescription = `## 1. Context
Users need audit history.
## 2. Acceptance Criteria
The API returns HTTP 200 with the saved value.
## 3. Test Plan
Run unit and integration tests.
## 4. Definition of Done
Tests pass and documentation is updated.
## 5. Dependencies
The audit service is available.`;

describe('findVaguePhrases', () => {
  it('matches case-insensitively with word boundaries', () => {
    const matches = findVaguePhrases(
      'The User-Friendly page works correctly. A breakfast is fast.'
    );

    expect(matches.map((match) => match.phrase)).toEqual([
      'User-Friendly',
      'works correctly',
      'fast',
    ]);
  });

  it('prefers longer overlapping phrases and preserves match order', () => {
    const matches = findVaguePhrases('It works as expected, correctly and seamless.');

    expect(matches.map((match) => match.phrase)).toEqual([
      'works as expected',
      'correctly',
      'seamless',
    ]);
  });
});

describe('normalizeSectionName', () => {
  it.each([
    ['## 1. Context', 'Context'],
    ['3) test plan:', 'Test Plan'],
    ['  4 - Definition   of   Done  ', 'Definition of Done'],
  ])('normalizes %s', (input, expected) => {
    expect(normalizeSectionName(input)).toBe(expected);
  });

  it('returns null for unknown sections', () => {
    expect(normalizeSectionName('Notes')).toBeNull();
  });
});

describe('parseStorySections', () => {
  it('parses template headings, trims content, and omits empty sections', () => {
    expect(
      parseStorySections(
        '## 1. Context\r\n Why\r\n## 2. Acceptance Criteria\r\n\r\n## 3. Test Plan\r\nManual steps\r\n## 4. Definition of Done\r\nDone\r\n## 5. Dependencies\r\nNone'
      )
    ).toEqual({
      Context: 'Why',
      'Test Plan': 'Manual steps',
      'Definition of Done': 'Done',
      Dependencies: 'None',
    });
  });

  it('parses bold and plain labels and stops at unknown headings', () => {
    expect(
      parseStorySections('**Context**\nWhy\n## Notes\nDo not bleed\nTest Plan: manual steps')
    ).toEqual({ Context: 'Why', 'Test Plan': 'manual steps' });
  });
});

describe('lintStoryDraft', () => {
  it('accepts a fully conformant draft', () => {
    const result = lintStoryDraft({ description: conformantDescription });

    expect(result.conformant).toBe(true);
    expect(result.issueCount).toBe(0);
    expect(result.sections.every((section) => section.status === 'pass')).toBe(true);
    expect(result.guidanceUrl).toBe(TEMPLATE_GUIDANCE_URL);
  });

  it('flags missing, including empty, required sections', () => {
    const result = lintStoryDraft({
      description: `${conformantDescription.replace('## 3. Test Plan\nRun unit and integration tests.\n', '')}\n## 3. Test Plan\n`,
    });
    const testPlan = result.sections.find((section) => section.section === 'Test Plan');

    expect(testPlan?.status).toBe('fail');
    expect(testPlan?.issues[0]).toMatchObject({
      code: 'missing-section',
      message: 'Missing required section: Test Plan',
      guidanceUrl: TEMPLATE_GUIDANCE_URL,
    });
  });

  it('uses the separate acceptance criteria field', () => {
    const result = lintStoryDraft({
      description: conformantDescription.replace(
        '## 2. Acceptance Criteria\nThe API returns HTTP 200 with the saved value.\n',
        ''
      ),
      acceptanceCriteria: 'The API returns HTTP 200.',
    });

    expect(
      result.sections.find((section) => section.section === 'Acceptance Criteria')?.status
    ).toBe('pass');
  });

  it('flags vague phrases in acceptance criteria', () => {
    const result = lintStoryDraft({
      description: conformantDescription.replace(
        'The API returns HTTP 200 with the saved value.',
        'The page works correctly and is user-friendly.'
      ),
    });
    const acceptance = result.sections.find((section) => section.section === 'Acceptance Criteria');

    expect(acceptance?.status).toBe('fail');
    expect(result.vagueMatches.map((match) => match.phrase)).toEqual([
      'works correctly',
      'user-friendly',
    ]);
    expect(acceptance?.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: 'vague-phrase', phrase: 'works correctly' }),
        expect.objectContaining({ code: 'vague-phrase', phrase: 'user-friendly' }),
      ])
    );
  });

  it('counts multiple missing sections and vague issues', () => {
    const result = lintStoryDraft({
      description: `## 1. Context\nContext\n## 2. Acceptance Criteria\nIt works correctly.`,
    });

    expect(result.issueCount).toBe(4);
    expect(result.issues.filter((issue) => issue.code === 'missing-section')).toHaveLength(3);
    expect(result.guidanceUrl).toBe(TEMPLATE_GUIDANCE_URL);
  });

  it('flags every section for an empty draft', () => {
    const result = lintStoryDraft({ description: '' });

    expect(result.issueCount).toBe(5);
    expect(result.sections.every((section) => section.issues[0]?.code === 'missing-section')).toBe(
      true
    );
  });
});
