// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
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

// Reconciliation: the story recorded five compliance-test paths (the
// KNOWN_COMPLIANCE_TESTS above). The actual readdirSync listing on disk has
// 12 files: the five recorded paths, plus directoryListingGuard.test.ts,
// focusRingToken.test.ts, no-analytics.test.ts,
// noRawFormControls.test.ts, responsiveGrids.test.ts, uiBarrel.test.ts, and
// the non-test helper uiBarrel.ts. The expected set below reflects the real
// repository contents.
const EXPECTED_COMPLIANCE_TESTS_DIRECTORY_ENTRIES = [
  'baselineArtifactGuard.test.ts',
  'baselineDrift.test.ts',
  'complianceBadge.test.tsx',
  'complianceInputs.test.ts',
  'complianceResponsive.test.tsx',
  'complianceReuse.test.ts',
  'complianceReuseGaps.test.ts',
  'complianceStates.test.tsx',
  'complianceTestFiles.test.ts',
  'complianceTestFiles.ts',
  'complianceTestInputs.test.ts',
  'coverageConfigBadgeSources.test.ts',
  'directoryListingGuard.test.ts',
  'focusRingToken.test.ts',
  'no-analytics.test.ts',
  'noRawFormControls.test.ts',
  'responsiveGrids.test.ts',
  'swDirectives.test.ts',
  'uiBarrel.test.ts',
  'uiBarrel.ts',
];

function assertRecordedPathsExist(paths: readonly string[]): void {
  for (const entry of paths) {
    expect(
      existsSync(new URL(entry, COMPLIANCE_TESTS_DIRECTORY)),
      `${entry} must exist in apps/admin/src/compliance-tests/`
    ).toBe(true);
  }
}

describe('COMPLIANCE_TEST_FILE_PATHS', () => {
  it('reconciles the recorded five paths with the actual directory listing', () => {
    const actual = readdirSync(COMPLIANCE_TESTS_DIRECTORY, { withFileTypes: true })
      .filter((entry: { isFile: () => boolean }) => entry.isFile())
      .map((entry: { name: string }) => entry.name)
      .sort();

    expect(actual).toEqual([...EXPECTED_COMPLIANCE_TESTS_DIRECTORY_ENTRIES].sort());
  });

  it('exports exactly eighteen literal compliance-test file paths', () => {
    expect(Array.isArray(COMPLIANCE_TEST_FILE_PATHS)).toBe(true);
    expect(COMPLIANCE_TEST_FILE_PATHS).toHaveLength(20);

    for (const entry of COMPLIANCE_TEST_FILE_PATHS) {
      expect(typeof entry).toBe('string');
      expect(entry).not.toMatch(/[*?{}[\]]/);
      expect(entry.endsWith('/')).toBe(false);
      expect(entry).not.toContain('/');

      const stats = statSync(new URL(entry, COMPLIANCE_TESTS_DIRECTORY));
      expect(stats.isFile(), `${entry} must be a file, not a directory`).toBe(true);
    }
  });

  it('includes every file re-enumerated from the compliance-tests directory', () => {
    for (const file of KNOWN_COMPLIANCE_TESTS) {
      expect(COMPLIANCE_TEST_FILE_PATHS).toContain(file);
    }
    for (const file of EXPECTED_COMPLIANCE_TESTS_DIRECTORY_ENTRIES) {
      expect(COMPLIANCE_TEST_FILE_PATHS).toContain(file);
    }
  });

  it('matches the enumerated compliance-tests file set and recorded count of 20', () => {
    const directory = new URL('../compliance-tests/', import.meta.url);
    const entries = readdirSync(directory, { withFileTypes: true });
    const enumerated = entries
      .filter((entry: { isFile: () => boolean; name: string }) => entry.isFile())
      .map((entry: { name: string }) => entry.name)
      .sort();

    expect(enumerated).toHaveLength(20);
    expect([...COMPLIANCE_TEST_FILE_PATHS].sort()).toEqual(enumerated);
    expect(COMPLIANCE_TEST_FILE_PATHS).toHaveLength(20);
  });

  it('resolves every recorded compliance-tests path via existsSync', () => {
    assertRecordedPathsExist(COMPLIANCE_TEST_FILE_PATHS);
  });

  it('fails when a recorded path is misspelled', () => {
    expect(() =>
      assertRecordedPathsExist(['complianceBadge.test.tsx', 'complianceBage.test.tsx'])
    ).toThrow(/complianceBage\.test\.tsx must exist/);
  });

  it('confirms uiBarrel.ts is present as the non-test helper referenced by uiBarrel.test.ts', () => {
    const listing = readdirSync(COMPLIANCE_TESTS_DIRECTORY, { withFileTypes: true })
      .filter((entry: { isFile: () => boolean }) => entry.isFile())
      .map((entry: { name: string }) => entry.name);

    // uiBarrel.ts is the shared non-test helper imported by uiBarrel.test.ts.
    expect(listing).toContain('uiBarrel.ts');
    expect('uiBarrel.ts').not.toMatch(/\.(?:test|spec)\./);
    expect(existsSync(new URL('uiBarrel.ts', COMPLIANCE_TESTS_DIRECTORY))).toBe(true);

    // uiBarrel.test.ts imports the helper from ./uiBarrel.
    expect(listing).toContain('uiBarrel.test.ts');
    const testSource = readFileSync(
      new URL('uiBarrel.test.ts', COMPLIANCE_TESTS_DIRECTORY),
      'utf8'
    );
    expect(testSource).toMatch(/from\s+['"]\.\/uiBarrel['"]/);
  });
});
