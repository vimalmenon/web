import { describe, it, expect } from 'vitest';
import { CHANGED_COMPONENT_PATHS } from './changed-components.manifest';

describe('changed component manifest', () => {
  it('exports a non-empty array of exactly 12 admin TSX component paths', () => {
    expect(Array.isArray(CHANGED_COMPONENT_PATHS)).toBe(true);
    expect(CHANGED_COMPONENT_PATHS).toHaveLength(12);

    for (const path of CHANGED_COMPONENT_PATHS) {
      expect(typeof path).toBe('string');
      expect(path.startsWith('apps/admin/src/')).toBe(true);
      expect(path.endsWith('.tsx')).toBe(true);
      expect(path).not.toContain('.test.tsx');
    }
  });
});
