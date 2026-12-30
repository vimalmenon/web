/**
 * Canonical four compliance test files (COM-1225).
 *
 * Exports the exact set of four compliance test file names that the focused
 * vitest suite targets. No filesystem access or side effects — callers pass
 * these names explicitly so comparisons and diffs are deterministic.
 */
export const COMPLIANCE_TEST_FILES = [
  'complianceReuseGaps.test.ts',
  'complianceResponsive.test.tsx',
  'complianceBadge.test.tsx',
  'complianceStates.test.tsx',
] as const;

export type ComplianceTestFile = (typeof COMPLIANCE_TEST_FILES)[number];
