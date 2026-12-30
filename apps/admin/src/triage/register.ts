/**
 * Triage register data model for captured UI standard violations (COM-2301).
 *
 * Provides a typed structure for classifying failures without modifying
 * existing source or test files.
 */

/**
 * Allowed UI standard categories for triage classification.
 */
export const TRIAGE_STANDARDS = [
  'mobile-first-375px',
  'touch-target-44px',
  'wcag-aa',
  'shared-component-reuse',
] as const;

/**
 * Union type of valid triage standards.
 */
export type TriageStandard = (typeof TRIAGE_STANDARDS)[number];

/**
 * A triage register entry representing a captured UI standard violation.
 */
export interface TriageEntry {
  /** Unique identifier for the failure */
  failureId: string;
  /** Source file or test that detected the failure */
  source: string;
  /** One or more UI standards violated */
  standards: TriageStandard[];
  /** Optional Linear story identifier for follow-up work */
  followUpStory: string | null;
  /** Additional context or notes about the failure */
  note: string;
}

/**
 * Runtime guard to check if a value is a valid TriageStandard.
 */
export function isTriageStandard(value: unknown): value is TriageStandard {
  return typeof value === 'string' && TRIAGE_STANDARDS.includes(value as TriageStandard);
}

/**
 * Factory function to create a validated TriageEntry.
 *
 * @throws {Error} If any standard in the array is invalid
 */
export function createTriageEntry(
  failureId: string,
  source: string,
  standards: TriageStandard[],
  followUpStory: string | null = null,
  note: string = ''
): TriageEntry {
  // Validate all standards
  for (const standard of standards) {
    if (!isTriageStandard(standard)) {
      throw new Error(
        `Invalid triage standard: ${standard}. Must be one of: ${TRIAGE_STANDARDS.join(', ')}`
      );
    }
  }

  return {
    failureId,
    source,
    standards,
    followUpStory,
    note,
  };
}
