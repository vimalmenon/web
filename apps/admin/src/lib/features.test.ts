import { describe, expect, it } from 'vitest';
import { statusTone, FEATURE_STATUSES, normalizeScope } from './features';

describe('statusTone', () => {
  it('maps feature statuses to tones', () => {
    expect(statusTone('live')).toBe('success');
    expect(statusTone('beta')).toBe('info');
    expect(statusTone('planned')).toBe('warning');
    expect(statusTone('deprecated')).toBe('neutral');
  });

  it('returns neutral for unknown statuses', () => {
    expect(statusTone('anything-else')).toBe('neutral');
  });
});

describe('FEATURE_STATUSES', () => {
  it('contains all feature statuses', () => {
    expect(FEATURE_STATUSES).toEqual(['live', 'beta', 'planned', 'deprecated']);
  });
});

describe('normalizeScope', () => {
  it('returns "Unscoped" for null', () => {
    expect(normalizeScope(null)).toBe('Unscoped');
  });

  it('returns "Unscoped" for undefined', () => {
    expect(normalizeScope(undefined)).toBe('Unscoped');
  });

  it('returns "Unscoped" for empty string', () => {
    expect(normalizeScope('')).toBe('Unscoped');
  });

  it('returns "Unscoped" for whitespace-only string', () => {
    expect(normalizeScope('   ')).toBe('Unscoped');
    expect(normalizeScope('\t\n')).toBe('Unscoped');
  });

  it('returns the scope value for a normal string', () => {
    expect(normalizeScope('admin')).toBe('admin');
    expect(normalizeScope('oracle')).toBe('oracle');
  });

  it('trims whitespace from a normal string', () => {
    expect(normalizeScope('  oracle  ')).toBe('oracle');
    expect(normalizeScope('\tadmin\n')).toBe('admin');
  });
});
