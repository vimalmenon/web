import { describe, expect, it } from 'vitest';
import { statusTone, FEATURE_STATUSES } from './features';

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
