// @vitest-environment node

import { describe, expect, it } from 'vitest';
import {
  diffComplianceTestFilesAgainstBaseline,
  diffNamedFilesAgainstBaseline,
} from './complianceTestFileDiffs';

const FOUR_NAMED_FILES = [
  'complianceReuseGaps.test.ts',
  'complianceResponsive.test.tsx',
  'complianceBadge.test.tsx',
  'complianceStates.test.tsx',
] as const;

describe('diffNamedFilesAgainstBaseline', () => {
  it('marks every named file present when all are in the baseline', () => {
    const baseline = [
      'complianceBadge.test.tsx',
      'complianceResponsive.test.tsx',
      'complianceReuseGaps.test.ts',
      'complianceStates.test.tsx',
    ];

    const result = diffNamedFilesAgainstBaseline(FOUR_NAMED_FILES, baseline);

    expect(result.missing).toEqual([]);
    expect(result.files).toEqual([
      { file: 'complianceReuseGaps.test.ts', present: true, status: 'present' },
      { file: 'complianceResponsive.test.tsx', present: true, status: 'present' },
      { file: 'complianceBadge.test.tsx', present: true, status: 'present' },
      { file: 'complianceStates.test.tsx', present: true, status: 'present' },
    ]);
  });

  it('marks missing files and returns the exact missing set in named-file order', () => {
    const baseline = ['complianceBadge.test.tsx', 'complianceStates.test.tsx'];

    const result = diffNamedFilesAgainstBaseline(FOUR_NAMED_FILES, baseline);

    expect(result.files).toEqual([
      { file: 'complianceReuseGaps.test.ts', present: false, status: 'missing' },
      { file: 'complianceResponsive.test.tsx', present: false, status: 'missing' },
      { file: 'complianceBadge.test.tsx', present: true, status: 'present' },
      { file: 'complianceStates.test.tsx', present: true, status: 'present' },
    ]);
    expect(result.missing).toEqual([
      'complianceReuseGaps.test.ts',
      'complianceResponsive.test.tsx',
    ]);
  });

  it('handles an empty baseline and does not mutate inputs', () => {
    const namedFiles = [...FOUR_NAMED_FILES];
    const baseline: string[] = [];
    const namedSnapshot = [...namedFiles];
    const baselineSnapshot = [...baseline];

    const result = diffNamedFilesAgainstBaseline(namedFiles, baseline);

    expect(result.missing).toEqual([...FOUR_NAMED_FILES]);
    expect(result.files.every((entry) => entry.status === 'missing')).toBe(true);
    expect(namedFiles).toEqual(namedSnapshot);
    expect(baseline).toEqual(baselineSnapshot);
  });

  it('returns empty results for empty named files and exposes the alias', () => {
    expect(diffNamedFilesAgainstBaseline([], ['a.test.ts'])).toEqual({
      files: [],
      missing: [],
    });
    expect(diffComplianceTestFilesAgainstBaseline).toBe(diffNamedFilesAgainstBaseline);
  });

  it('deduplicates repeated missing named files in the missing set', () => {
    const result = diffNamedFilesAgainstBaseline(
      ['missing.test.ts', 'missing.test.ts', 'present.test.ts'],
      ['present.test.ts']
    );

    expect(result.files).toHaveLength(3);
    expect(result.missing).toEqual(['missing.test.ts']);
  });
});
