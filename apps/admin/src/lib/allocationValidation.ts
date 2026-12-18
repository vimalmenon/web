export type AllocationField = 'admin' | 'vimalmenon' | 'completeautomate';

export const ALLOCATION_FIELDS: readonly AllocationField[] = [
  'admin',
  'vimalmenon',
  'completeautomate',
];

export type AllocationMap = Record<AllocationField, number>;

export interface AllocationValidationResult {
  fieldErrors: Partial<Record<AllocationField, string>>;
  sumError: string | null;
  valid: boolean;
}

/**
 * Requires finite allocations from 10 to 100 that total exactly 100.
 * When a current map is provided, each allocation may change by at most 10 points.
 */
export function validateAllocations(
  allocations: AllocationMap,
  current?: AllocationMap
): AllocationValidationResult {
  const fieldErrors: AllocationValidationResult['fieldErrors'] = {};
  let sumError: string | null = null;

  for (const name of ALLOCATION_FIELDS) {
    const value = allocations[name];
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      fieldErrors[name] = `allocation for '${name}' must be a number`;
    } else if (value < 10) {
      fieldErrors[name] = `allocation for '${name}' must be at least 10`;
    } else if (value > 100) {
      fieldErrors[name] = `allocation for '${name}' must be at most 100`;
    }
  }

  if (Object.keys(fieldErrors).length === 0) {
    const total = ALLOCATION_FIELDS.reduce((sum, name) => sum + allocations[name], 0);
    if (total !== 100) {
      sumError = `allocations must sum to exactly 100 (got ${total})`;
    }

    if (current !== undefined) {
      for (const name of ALLOCATION_FIELDS) {
        const diff = Math.abs(allocations[name] - current[name]);
        if (diff > 10) {
          fieldErrors[name] =
            `allocation for '${name}' may not change by more than 10 points (change is ${diff})`;
        }
      }
    }
  }

  return {
    fieldErrors,
    sumError,
    valid: Object.keys(fieldErrors).length === 0 && sumError === null,
  };
}
