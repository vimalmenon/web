/**
 * Canonical eight compliance test files (COM-944).
 *
 * Exports the exact set of eight compliance test file names that the full
 * vitest suite targets. No filesystem access or side effects — callers pass
 * these names explicitly so comparisons and diffs are deterministic.
 *
 * This is distinct from COMPLIANCE_TEST_FILES (the focused four-file suite).
 */
export const COMPLIANCE_PATHS = [
  'complianceReuse.test.ts',
  'complianceTestFiles.test.ts',
  'directoryListingGuard.test.ts',
  'focusRingToken.test.ts',
  'no-analytics.test.ts',
  'noRawFormControls.test.ts',
  'responsiveGrids.test.ts',
  'uiBarrel.test.ts',
] as const;

export type CompliancePath = (typeof COMPLIANCE_PATHS)[number];
