// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const EXPECTED_COMPLIANCE_TEST_FILES = [
  'complianceBadge.test.tsx',
  'complianceResponsive.test.tsx',
  'complianceReuse.test.ts',
  'complianceReuseGaps.test.ts',
  'complianceStates.test.tsx',
  'directoryListingGuard.test.ts',
  'evidenceSectionCounts.test.ts',
  'focusRingToken.test.ts',
  'no-analytics.test.ts',
  'noRawFormControls.test.ts',
  'responsiveGrids.test.ts',
  'uiBarrel.test.ts',
  'uiBarrel.ts',
] as const;

describe('compliance-tests directory listing guard', () => {
  it('matches the recorded sorted file set', () => {
    const entries = readdirSync(new URL('.', import.meta.url)) as string[];

    expect([...entries].sort()).toEqual([...EXPECTED_COMPLIANCE_TEST_FILES].sort());
  });
});
