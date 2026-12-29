// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COMPLIANCE_TEST_FILE_PATHS } from './complianceTestFilePaths';

const COMPLIANCE_TESTS_DIRECTORY = new URL('../compliance-tests/', import.meta.url);
const KNOWN_COMPLIANCE_TESTS = [
  'complianceBadge.test.tsx',
  'complianceResponsive.test.tsx',
  'complianceReuse.test.ts',
  'complianceReuseGaps.test.ts',
  'complianceStates.test.tsx',
];

describe('COMPLIANCE_TEST_FILE_PATHS', () => {
  it('exports exactly ten literal compliance-test file paths', () => {
    expect(Array.isArray(COMPLIANCE_TEST_FILE_PATHS)).toBe(true);
    expect(COMPLIANCE_TEST_FILE_PATHS).toHaveLength(10);

    for (const entry of COMPLIANCE_TEST_FILE_PATHS) {
      expect(typeof entry).toBe('string');
      expect(entry).not.toMatch(/[*?{}[\]]/);
      expect(entry.endsWith('/')).toBe(false);
      expect(entry).not.toContain('/');

      const stats = statSync(new URL(entry, COMPLIANCE_TESTS_DIRECTORY));
      expect(stats.isFile(), `${entry} must be a file, not a directory`).toBe(true);
    }
  });

  it('includes the five known compliance-tests files plus responsiveGrids, no-analytics, focusRingToken, noRawFormControls, and uiBarrel', () => {
    for (const file of KNOWN_COMPLIANCE_TESTS) {
      expect(COMPLIANCE_TEST_FILE_PATHS).toContain(file);
    }
    expect(COMPLIANCE_TEST_FILE_PATHS).toContain('responsiveGrids.test.ts');
    expect(COMPLIANCE_TEST_FILE_PATHS).toContain('no-analytics.test.ts');
    expect(COMPLIANCE_TEST_FILE_PATHS).toContain('focusRingToken.test.ts');
    expect(COMPLIANCE_TEST_FILE_PATHS).toContain('noRawFormControls.test.ts');
    expect(COMPLIANCE_TEST_FILE_PATHS).toContain('uiBarrel.test.ts');
  });

  it('recorded list length matches re-enumerated compliance-tests directory count', () => {
    const enumerated = readdirSync(COMPLIANCE_TESTS_DIRECTORY, { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
      .filter((name) => /\.test\.(ts|tsx)$/.test(name));

    expect(COMPLIANCE_TEST_FILE_PATHS.length).toBe(enumerated.length);
  });
});
