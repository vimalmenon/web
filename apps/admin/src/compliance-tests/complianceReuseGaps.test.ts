/**
 * Compliance shared-primitive reuse audit (COM-1862, follow-up).
 *
 * Audited compliance UI components:
 * - StoryRow.tsx: reuses the shared Badge primitive. Gap: its Apollo review
 *   callout panel is a hand-rolled div (rounded border border-accent/30
 *   bg-accent/5) because components/ui/index.tsx has no shared Callout/Panel
 *   primitive yet. Tracked as a follow-up to extract a shared Callout.
 */
// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('compliance shared-primitive reuse gaps', () => {
  it.skip('StoryRow inline Apollo review callout should reuse a shared Callout primitive — reason: no shared ui/* Callout/Panel primitive exists yet (follow-up COM-1862)', () => {
    // Follow-up: once components/ui exposes a Callout/Panel primitive, replace
    // the hand-rolled div in StoryRow.tsx and delete this skipped test.
  });

  it('imports the shared Badge without using Card, EmptyNote, or ErrorNote as a substitute', () => {
    const source: string = readFileSync(
      new URL('../components/ui/StoryRow.tsx', import.meta.url),
      'utf8'
    );
    const sharedImports = Array.from(
      source.matchAll(/^\s*import\s*\{([^}]*)\}\s*from\s*['"]\.\/index['"]/gm),
      ([, names]) => names
    ).join(',');

    expect(sharedImports).toMatch(/\bBadge\b/);
    expect(sharedImports).not.toMatch(/\b(?:Card|EmptyNote|ErrorNote)\b/);
  });
});
