/**
 * Literal compliance-test file paths from the COM-984 re-enumeration.
 *
 * Entries are exact file names in apps/admin/src/compliance-tests/ — no globs
 * and no directory entries.
 */
export const COMPLIANCE_TEST_FILE_PATHS = [
  'complianceBadge.test.tsx',
  'complianceResponsive.test.tsx',
  'complianceReuse.test.ts',
  'complianceReuseGaps.test.ts',
  'complianceStates.test.tsx',
  'no-analytics.test.ts',
  'responsiveGrids.test.ts',
] as const;
