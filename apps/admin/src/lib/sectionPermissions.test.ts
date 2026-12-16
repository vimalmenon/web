import { describe, expect, it } from 'vitest';
import { resolveSectionPermissions } from './sectionPermissions';

describe('resolveSectionPermissions', () => {
  it.each([
    [
      { isAdmin: true, groups: [] },
      { sophia: true, qa: true },
    ],
    [
      { isAdmin: true, groups: ['Other'] },
      { sophia: true, qa: true },
    ],
    [
      { isAdmin: false, groups: ['Other'] },
      { sophia: false, qa: false },
    ],
    [
      { isAdmin: true, groups: ['Admin', 'QA'] },
      { sophia: false, qa: true },
    ],
    [
      { isAdmin: true, groups: [' Sophia ', 'QA'] },
      { sophia: true, qa: true },
    ],
    [
      { isAdmin: true, groups: ['qa-team'] },
      { sophia: false, qa: true },
    ],
    [
      { isAdmin: true, groups: [''] },
      { sophia: true, qa: true },
    ],
  ])('resolves %j to %j', (input, expected) => {
    expect(resolveSectionPermissions(input)).toEqual(expected);
  });
});
