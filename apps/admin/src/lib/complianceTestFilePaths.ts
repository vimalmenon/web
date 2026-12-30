/**
 * Literal compliance-test file paths re-enumerated from
 * apps/admin/src/compliance-tests/ (COM-1186, extending the COM-984 list).
 *
 * Entries are exact file names in apps/admin/src/compliance-tests/ — no globs
 * and no directory entries.
 */
export const COMPLIANCE_TEST_FILE_PATHS = [
  'baselineDrift.test.ts',
  'baselineReadOnlyGuard.test.ts',
  'complianceBadge.test.tsx',
  'complianceResponsive.test.tsx',
  'complianceReuse.test.ts',
  'complianceReuseGaps.test.ts',
  'complianceStates.test.tsx',
  'complianceTestFiles.test.ts',
  'complianceTestFiles.ts',
  'directoryListingGuard.test.ts',
  'focusRingToken.test.ts',
  'no-analytics.test.ts',
  'noRawFormControls.test.ts',
  'responsiveGrids.test.ts',
  'uiBarrel.test.ts',
  'uiBarrel.ts',
] as const;
