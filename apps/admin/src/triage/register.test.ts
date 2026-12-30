// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { describe, expect, it } from 'vitest';
import {
  TRIAGE_STANDARDS,
  createTriageEntry,
  isTriageStandard,
  type TriageStandard,
} from './register';

describe('TRIAGE_STANDARDS', () => {
  it('contains exactly the four allowed standards', () => {
    expect(TRIAGE_STANDARDS).toEqual([
      'mobile-first-375px',
      'touch-target-44px',
      'wcag-aa',
      'shared-component-reuse',
    ]);
  });

  it('is readonly (const assertion)', () => {
    // TypeScript enforces readonly at compile time; this test verifies runtime shape
    expect(Array.isArray(TRIAGE_STANDARDS)).toBe(true);
    expect(TRIAGE_STANDARDS.length).toBe(4);
  });
});

describe('isTriageStandard', () => {
  it('accepts all four valid standards', () => {
    expect(isTriageStandard('mobile-first-375px')).toBe(true);
    expect(isTriageStandard('touch-target-44px')).toBe(true);
    expect(isTriageStandard('wcag-aa')).toBe(true);
    expect(isTriageStandard('shared-component-reuse')).toBe(true);
  });

  it('rejects invalid string values', () => {
    expect(isTriageStandard('invalid-standard')).toBe(false);
    expect(isTriageStandard('mobile-first')).toBe(false);
    expect(isTriageStandard('')).toBe(false);
  });

  it('rejects non-string values', () => {
    expect(isTriageStandard(null)).toBe(false);
    expect(isTriageStandard(undefined)).toBe(false);
    expect(isTriageStandard(123)).toBe(false);
    expect(isTriageStandard({})).toBe(false);
    expect(isTriageStandard([])).toBe(false);
  });
});

describe('createTriageEntry', () => {
  it('creates a valid entry with all fields', () => {
    const entry = createTriageEntry(
      'failure-001',
      'src/components/Badge.tsx',
      ['wcag-aa', 'touch-target-44px'],
      'COM-1234',
      'Badge lacks ARIA label'
    );

    expect(entry).toEqual({
      failureId: 'failure-001',
      source: 'src/components/Badge.tsx',
      standards: ['wcag-aa', 'touch-target-44px'],
      followUpStory: 'COM-1234',
      note: 'Badge lacks ARIA label',
    });
  });

  it('creates an entry with optional fields defaulted', () => {
    const entry = createTriageEntry('failure-002', 'src/pages/Home.tsx', ['mobile-first-375px']);

    expect(entry).toEqual({
      failureId: 'failure-002',
      source: 'src/pages/Home.tsx',
      standards: ['mobile-first-375px'],
      followUpStory: null,
      note: '',
    });
  });

  it('creates an entry with empty standards array', () => {
    const entry = createTriageEntry('failure-003', 'src/components/Card.tsx', []);

    expect(entry.standards).toEqual([]);
  });

  it('throws on invalid standard in array', () => {
    expect(() =>
      createTriageEntry('failure-004', 'src/components/Button.tsx', [
        'wcag-aa',
        'invalid-standard' as TriageStandard,
      ])
    ).toThrow(/Invalid triage standard: invalid-standard/);
  });

  it('throws with helpful error message listing valid standards', () => {
    expect(() =>
      createTriageEntry('failure-005', 'src/components/Input.tsx', [
        'bad-standard' as TriageStandard,
      ])
    ).toThrow(
      /Must be one of: mobile-first-375px, touch-target-44px, wcag-aa, shared-component-reuse/
    );
  });
});
