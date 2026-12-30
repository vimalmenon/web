/**
 * Literal compliance-test file paths from the complianceReuse re-enumeration.
 *
 * Entries are exact file names in apps/admin/src/compliance-tests/ — no globs,
 * no directory entries, and no readdirSync-derived entries at list definition.
 */
export const COMPLIANCE_TEST_FILE_PATHS = [
  'complianceBadge.test.tsx',
  'complianceResponsive.test.tsx',
  'complianceReuse.test.ts',
  'complianceReuseGaps.test.ts',
  'complianceStates.test.tsx',
  'directoryListingGuard.test.ts',
  'focusRingToken.test.ts',
  'no-analytics.test.ts',
  'noRawFormControls.test.ts',
  'responsiveGrids.test.ts',
  'uiBarrel.test.ts',
  'uiBarrel.ts',
] as const;
