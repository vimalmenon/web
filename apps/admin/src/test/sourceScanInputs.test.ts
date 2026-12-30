// @vitest-environment node

import { describe, expect, it } from 'vitest';
import { enumerateSourceScanInputs } from './sourceScanInputs';

describe('enumerateSourceScanInputs', () => {
  it('returns a string array', () => {
    const result = enumerateSourceScanInputs();
    expect(Array.isArray(result)).toBe(true);
    for (const item of result) {
      expect(typeof item).toBe('string');
    }
  });

  it('returns paths relative to the admin app root (no leading slash)', () => {
    const result = enumerateSourceScanInputs();
    for (const path of result) {
      expect(path.startsWith('/')).toBe(false);
      expect(path.startsWith('\\')).toBe(false);
    }
  });

  it('returns paths using POSIX separators', () => {
    const result = enumerateSourceScanInputs();
    for (const path of result) {
      expect(path.includes('\\')).toBe(false);
    }
  });

  it('returns no duplicates', () => {
    const result = enumerateSourceScanInputs();
    const unique = new Set(result);
    expect(unique.size).toBe(result.length);
  });

  it('returns paths in sorted order (code-unit comparator)', () => {
    const result = enumerateSourceScanInputs();
    const sorted = [...result].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    expect(result).toEqual(sorted);
  });

  it('returns only .tsx source files (no test files)', () => {
    const result = enumerateSourceScanInputs();
    for (const path of result) {
      expect(path.endsWith('.tsx')).toBe(true);
      expect(path.endsWith('.test.tsx')).toBe(false);
      expect(path.endsWith('.spec.tsx')).toBe(false);
    }
  });

  it('returns paths under src/', () => {
    const result = enumerateSourceScanInputs();
    for (const path of result) {
      expect(path.startsWith('src/')).toBe(true);
    }
  });

  it('is deterministic: two consecutive calls return identical arrays', () => {
    const first = enumerateSourceScanInputs();
    const second = enumerateSourceScanInputs();
    expect(first).toEqual(second);
  });

  it('includes known source files (e.g. App.tsx)', () => {
    const result = enumerateSourceScanInputs();
    expect(result).toContain('src/App.tsx');
  });
});
