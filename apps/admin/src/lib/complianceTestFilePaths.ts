// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { readdirSync } from 'node:fs';

/**
 * Literal compliance-test file paths re-enumerated from
 * apps/admin/src/compliance-tests/ (COM-1186, extending the COM-984 list).
 *
 * Entries are exact file names in apps/admin/src/compliance-tests/ — no globs
 * and no directory entries.
 */
export const COMPLIANCE_TEST_FILE_PATHS = [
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
] as const;

/**
 * Dynamic enumerator for compliance-tests/*.test.ts(x) inputs (COM-2340).
 *
 * Uses node:fs to read the compliance-tests directory, filters for test files
 * only (*.test.ts and *.test.tsx), and returns paths relative to the admin app
 * root (e.g., "src/compliance-tests/complianceBadge.test.tsx"), sorted
 * lexicographically for deterministic output.
 *
 * This is separate from COMPLIANCE_TEST_FILE_PATHS (which includes all files
 * in the directory, including non-test helpers like uiBarrel.ts).
 */
export function enumerateComplianceTestInputs(): string[] {
  const complianceTestsDir = new URL('../compliance-tests/', import.meta.url);
  const entries = readdirSync(complianceTestsDir, { withFileTypes: true });

  const testFiles = entries
    .filter(
      (entry: { isFile: () => boolean; name: string }) =>
        entry.isFile() && /\.test\.tsx?$/.test(entry.name)
    )
    .map((entry: { name: string }) => `src/compliance-tests/${entry.name}`)
    .sort();

  return testFiles;
}
