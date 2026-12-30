// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COMPLIANCE_TEST_FILE_PATHS } from '../lib/complianceTestFilePaths';

/**
 * Single deterministic source of truth for the compliance-tests baseline list.
 * Resolves to the same names as COMPLIANCE_TEST_FILE_PATHS exported from
 * apps/admin/src/lib/complianceTestFilePaths.ts (COM-1226).
 */
const EXPECTED_COMPLIANCE_TEST_FILES = COMPLIANCE_TEST_FILE_PATHS;

describe('compliance-tests directory listing guard', () => {
  it('matches the recorded sorted file set', () => {
    const entries = readdirSync(new URL('.', import.meta.url)) as string[];

    expect([...entries].sort()).toEqual([...EXPECTED_COMPLIANCE_TEST_FILES].sort());
  });
});
