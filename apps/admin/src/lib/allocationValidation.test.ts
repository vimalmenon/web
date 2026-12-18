import { describe, expect, it } from 'vitest';
import { validateAllocations } from './allocationValidation';

describe('validateAllocations', () => {
  const current = { admin: 20, vimalmenon: 30, completeautomate: 50 };

  it('rejects a value below 10', () => {
    const result = validateAllocations({
      admin: 5,
      vimalmenon: 45,
      completeautomate: 50,
    });

    expect(result.fieldErrors.admin).toContain('at least 10');
    expect(result.valid).toBe(false);
  });

  it('rejects a value above 100', () => {
    const result = validateAllocations({
      admin: 101,
      vimalmenon: 30,
      completeautomate: 50,
    });

    expect(result.fieldErrors.admin).toContain('at most 100');
  });

  it('rejects a total other than 100', () => {
    const result = validateAllocations({
      admin: 20,
      vimalmenon: 30,
      completeautomate: 49,
    });

    expect(result.sumError).toContain('sum to exactly 100');
    expect(result.valid).toBe(false);
  });

  it('rejects swings greater than 10 points from current allocations', () => {
    const result = validateAllocations(
      { admin: 31, vimalmenon: 30, completeautomate: 39 },
      current
    );

    expect(result.fieldErrors.admin).toContain('may not change by more than 10 points');
    expect(result.fieldErrors.completeautomate).toContain('may not change by more than 10 points');
    expect(result.valid).toBe(false);
  });

  it('allows swings of exactly 10 points', () => {
    const result = validateAllocations(
      { admin: 30, vimalmenon: 30, completeautomate: 40 },
      current
    );

    expect(result.valid).toBe(true);
  });

  it('skips the swing check when current allocations are omitted', () => {
    const result = validateAllocations({
      admin: 50,
      vimalmenon: 20,
      completeautomate: 30,
    });

    expect(result.valid).toBe(true);
  });

  it('accepts the default allocations without errors', () => {
    const result = validateAllocations(current);

    expect(result.valid).toBe(true);
    expect(result.fieldErrors).toEqual({});
    expect(result.sumError).toBe(null);
  });
});
