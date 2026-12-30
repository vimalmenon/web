// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COMPLIANCE_TEST_FILE_PATHS } from './complianceTestFilePaths';

const COMPLIANCE_TESTS_DIRECTORY = new URL('../compliance-tests/', import.meta.url);

describe('COMPLIANCE_TEST_FILE_PATHS covers noRawFormControls.test.ts re-enumeration (COM-1188)', () => {
  it('includes noRawFormControls.test.ts and every re-enumerated compliance-test file as literal paths', () => {
    const reEnumerated = readdirSync(COMPLIANCE_TESTS_DIRECTORY, { withFileTypes: true })
      .filter((entry: { isFile: () => boolean; name: string }) => entry.isFile())
      .map((entry: { name: string }) => entry.name)
      .sort();

    expect(COMPLIANCE_TEST_FILE_PATHS).toContain('noRawFormControls.test.ts');
    expect([...COMPLIANCE_TEST_FILE_PATHS].sort()).toEqual(reEnumerated);

    for (const entry of COMPLIANCE_TEST_FILE_PATHS) {
      expect(typeof entry).toBe('string');
      expect(entry).not.toContain('*');
      expect(entry).not.toContain('**');
      expect(entry.endsWith('/')).toBe(false);
    }
  });

  it('keeps the recorded list length equal to the noRawFormControls re-enumeration count', () => {
    const reEnumeratedCount = readdirSync(COMPLIANCE_TESTS_DIRECTORY, {
      withFileTypes: true,
    }).filter((entry: { isFile: () => boolean }) => entry.isFile()).length;

    expect(COMPLIANCE_TEST_FILE_PATHS.length).toBe(reEnumeratedCount);
  });
});
