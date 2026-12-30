// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COMPLIANCE_TEST_FILES } from './complianceTestFiles';

const COMPLIANCE_TESTS_DIRECTORY = new URL('./', import.meta.url);

describe('COMPLIANCE_TEST_FILES fixture (COM-1225)', () => {
  it('exports exactly four compliance test file names', () => {
    expect(Array.isArray(COMPLIANCE_TEST_FILES)).toBe(true);
    expect(COMPLIANCE_TEST_FILES).toHaveLength(4);
  });

  it('contains no duplicates', () => {
    const unique = new Set(COMPLIANCE_TEST_FILES);
    expect(unique.size).toBe(COMPLIANCE_TEST_FILES.length);
  });

  it('each name is a literal string with no globs or slashes', () => {
    for (const entry of COMPLIANCE_TEST_FILES) {
      expect(typeof entry).toBe('string');
      expect(entry).not.toContain('*');
      expect(entry).not.toContain('**');
      expect(entry).not.toContain('/');
      expect(entry.endsWith('/')).toBe(false);
    }
  });

  it('every name corresponds to a file that exists on disk in the compliance-tests directory', () => {
    for (const entry of COMPLIANCE_TEST_FILES) {
      const fullPath = new URL(entry, COMPLIANCE_TESTS_DIRECTORY);
      expect(existsSync(fullPath), `${entry} must exist in compliance-tests/`).toBe(true);
    }
  });

  it('every file is readable via readFileSync', () => {
    for (const entry of COMPLIANCE_TEST_FILES) {
      const fullPath = new URL(entry, COMPLIANCE_TESTS_DIRECTORY);
      const source = readFileSync(fullPath, 'utf8');
      expect(source.length).toBeGreaterThan(0);
    }
  });
});
