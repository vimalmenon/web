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
  it('exports exactly eleven literal compliance-test file paths', () => {
    expect(Array.isArray(COMPLIANCE_TEST_FILE_PATHS)).toBe(true);
    expect(COMPLIANCE_TEST_FILE_PATHS).toHaveLength(11);

    for (const entry of COMPLIANCE_TEST_FILE_PATHS) {
      expect(typeof entry).toBe('string');
      expect(entry).not.toMatch(/[*?{}[\]]/);
      expect(entry.endsWith('/')).toBe(false);
      expect(entry).not.toContain('/');

      const stats = statSync(new URL(entry, COMPLIANCE_TESTS_DIRECTORY));
      expect(stats.isFile(), `${entry} must be a file, not a directory`).toBe(true);
    }
  });

  it('includes the five known compliance-tests files plus responsiveGrids and no-analytics', () => {
    for (const file of KNOWN_COMPLIANCE_TESTS) {
      expect(COMPLIANCE_TEST_FILE_PATHS).toContain(file);
    }
    expect(COMPLIANCE_TEST_FILE_PATHS).toContain('responsiveGrids.test.ts');
    expect(COMPLIANCE_TEST_FILE_PATHS).toContain('no-analytics.test.ts');
  });

  it('cross-checks the literal list against the enumerated compliance-tests directory', () => {
    const directory = new URL('../compliance-tests/', import.meta.url);
    const files = readdirSync(directory, { withFileTypes: true });
    const testFiles = files
      .filter(
        (entry: { isFile: () => boolean; name: string }) =>
          entry.isFile() && /\.(?:test|spec)\.(?:ts|tsx)$/.test(entry.name)
      )
      .map((entry: { name: string }) => entry.name)
      .sort();

    expect([...COMPLIANCE_TEST_FILE_PATHS].sort()).toEqual(testFiles);
    expect(COMPLIANCE_TEST_FILE_PATHS).toHaveLength(11);
  });
});
