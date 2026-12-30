// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COMPLIANCE_TEST_FILE_PATHS } from './complianceTestFilePaths';

const COMPLIANCE_TESTS_DIRECTORY = new URL('../compliance-tests/', import.meta.url);
const FIVE_KNOWN_FILES = [
  'complianceBadge.test.tsx',
  'complianceResponsive.test.tsx',
  'complianceReuse.test.ts',
  'complianceReuseGaps.test.ts',
  'complianceStates.test.tsx',
];

describe('COMPLIANCE_TEST_FILE_PATHS literal path list', () => {
  it('asserts list length equals 12', () => {
    expect(Array.isArray(COMPLIANCE_TEST_FILE_PATHS)).toBe(true);
    expect(COMPLIANCE_TEST_FILE_PATHS).toHaveLength(12);
  });

  it('asserts no entry contains glob characters', () => {
    for (const entry of COMPLIANCE_TEST_FILE_PATHS) {
      expect(typeof entry).toBe('string');
      expect(entry).not.toMatch(/[*?[\]{}]/);
      expect(entry.endsWith('/')).toBe(false);
      expect(entry).not.toContain('/');
    }
  });

  it('asserts no entry resolves to a directory via statSync', () => {
    for (const entry of COMPLIANCE_TEST_FILE_PATHS) {
      const stats = statSync(new URL(entry, COMPLIANCE_TESTS_DIRECTORY), {
        throwIfNoEntry: false,
      });
      expect(stats).toBeDefined();
      expect(stats?.isDirectory()).toBe(false);
    }
  });

  it('asserts the five known compliance-tests files are included', () => {
    for (const file of FIVE_KNOWN_FILES) {
      expect(COMPLIANCE_TEST_FILE_PATHS).toContain(file);
    }
  });
});
