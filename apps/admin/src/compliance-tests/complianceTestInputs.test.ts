// @vitest-environment node

import { describe, expect, it } from 'vitest';
import { enumerateComplianceTestInputs } from '../lib/complianceTestFilePaths';

describe('enumerateComplianceTestInputs (COM-2340)', () => {
  it('returns an array of strings', () => {
    const inputs = enumerateComplianceTestInputs();
    expect(Array.isArray(inputs)).toBe(true);
    for (const input of inputs) {
      expect(typeof input).toBe('string');
    }
  });

  it('includes every compliance-tests/*.test.ts and *.test.tsx file', () => {
    const inputs = enumerateComplianceTestInputs();

    // Known test files in the directory
    const expectedTestFiles = [
      'src/compliance-tests/baselineArtifactGuard.test.ts',
      'src/compliance-tests/baselineDrift.test.ts',
      'src/compliance-tests/complianceBadge.test.tsx',
      'src/compliance-tests/complianceResponsive.test.tsx',
      'src/compliance-tests/complianceReuse.test.ts',
      'src/compliance-tests/complianceReuseGaps.test.ts',
      'src/compliance-tests/complianceStates.test.tsx',
      'src/compliance-tests/complianceTestFiles.test.ts',
      'src/compliance-tests/directoryListingGuard.test.ts',
      'src/compliance-tests/focusRingToken.test.ts',
      'src/compliance-tests/no-analytics.test.ts',
      'src/compliance-tests/noRawFormControls.test.ts',
      'src/compliance-tests/responsiveGrids.test.ts',
      'src/compliance-tests/uiBarrel.test.ts',
    ];

    for (const expected of expectedTestFiles) {
      expect(inputs).toContain(expected);
    }
  });

  it('excludes non-test files (uiBarrel.ts, complianceTestFiles.ts)', () => {
    const inputs = enumerateComplianceTestInputs();

    expect(inputs).not.toContain('src/compliance-tests/uiBarrel.ts');
    expect(inputs).not.toContain('src/compliance-tests/complianceTestFiles.ts');
  });

  it('returns paths relative to the admin app root', () => {
    const inputs = enumerateComplianceTestInputs();

    for (const input of inputs) {
      expect(input).toMatch(/^src\/compliance-tests\/.+\.test\.tsx?$/);
    }
  });

  it('returns paths in sorted order', () => {
    const inputs = enumerateComplianceTestInputs();
    const sorted = [...inputs].sort();

    expect(inputs).toEqual(sorted);
  });

  it('returns only test files (matching *.test.ts or *.test.tsx)', () => {
    const inputs = enumerateComplianceTestInputs();

    for (const input of inputs) {
      expect(input).toMatch(/\.test\.tsx?$/);
    }
  });
});
