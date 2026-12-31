/**
 * Deterministic catalogue of every file read via `readFileSync` across the
 * eight Apollo-affected test/config files (COM-2404).
 *
 * Paths are absolute (resolved from the admin app root) and sorted
 * lexicographically. The array is frozen at module load so consumers cannot
 * mutate it.
 *
 * Sources:
 * - vite.config.ts → src/service-worker.template.js
 * - src/sw.test.ts → src/service-worker.template.js (deduplicated)
 * - src/styles/design-tokens.test.ts → src/styles/design-tokens.ts
 * - src/compliance-tests/complianceReuseGaps.test.ts →
 *     src/components/ui/StoryRow.tsx + every file in COMPLIANCE_TEST_FILE_PATHS
 * - src/compliance-tests/complianceBadge.test.tsx → src/index.css
 * - src/compliance-tests/focusRingToken.test.ts → src/index.css (dedup), src/lib/focusRing.ts
 * - src/compliance-tests/responsiveGrids.test.ts → src/pages/FeaturesPage.tsx
 * - src/compliance-tests/swDirectives.test.ts → src/sw.test.ts
 */

/**
 * Absolute paths resolved from `new URL(..., import.meta.url)` calls in the
 * eight Apollo-affected files. The admin app root is three levels above this
 * file (src/lib/ → src/ → apps/admin/).
 */
const ADMIN_ROOT = new URL('../../', import.meta.url).pathname.replace(/\/$/, '');

const STATIC_TARGETS = [
  // vite.config.ts + src/sw.test.ts (same target, deduplicated)
  `${ADMIN_ROOT}/src/service-worker.template.js`,
  // src/styles/design-tokens.test.ts
  `${ADMIN_ROOT}/src/styles/design-tokens.ts`,
  // src/compliance-tests/complianceReuseGaps.test.ts (static read)
  `${ADMIN_ROOT}/src/components/ui/StoryRow.tsx`,
  // src/compliance-tests/complianceBadge.test.tsx + focusRingToken.test.ts (dedup)
  `${ADMIN_ROOT}/src/index.css`,
  // src/compliance-tests/focusRingToken.test.ts
  `${ADMIN_ROOT}/src/lib/focusRing.ts`,
  // src/compliance-tests/responsiveGrids.test.ts
  `${ADMIN_ROOT}/src/pages/FeaturesPage.tsx`,
  // src/compliance-tests/swDirectives.test.ts
  `${ADMIN_ROOT}/src/sw.test.ts`,
] as const;

/**
 * The 19 compliance-tests files read dynamically by complianceReuseGaps.test.ts
 * via `readFileSync(new URL(\`./\${file}\`, import.meta.url), 'utf8')`.
 *
 * Each entry is resolved to an absolute path under src/compliance-tests/.
 */
const COMPLIANCE_TEST_FILE_NAMES = [
  'baselineArtifactGuard.test.ts',
  'baselineDrift.test.ts',
  'complianceBadge.test.tsx',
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

const DYNAMIC_TARGETS = COMPLIANCE_TEST_FILE_NAMES.map(
  (name) => `${ADMIN_ROOT}/src/compliance-tests/${name}`
);

/**
 * Every unique readFileSync target path across the eight Apollo-affected files,
 * sorted lexicographically.
 */
export const readFileSyncTargets: readonly string[] = [
  ...new Set([...STATIC_TARGETS, ...DYNAMIC_TARGETS]),
].sort();
