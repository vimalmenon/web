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
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

type ScopeMatchLabel = 'OAuth scope' | 'story scope';

interface ScopeMatch {
  file: string;
  line: number;
  label: ScopeMatchLabel;
}

interface UnvalidatedScopeMatch {
  file?: unknown;
  line?: unknown;
  label?: unknown;
}

const VALID_SCOPE_LABELS: readonly ScopeMatchLabel[] = ['OAuth scope', 'story scope'];

const COMPLIANCE_SCOPE_FILES = [
  'complianceBadge.test.tsx',
  'complianceResponsive.test.tsx',
  'complianceReuse.test.ts',
  'complianceReuseGaps.test.ts',
  'complianceStates.test.tsx',
  'directoryListingGuard.test.ts',
  'evidenceSectionCounts.test.ts',
  'focusRingToken.test.ts',
  'no-analytics.test.ts',
  'noRawFormControls.test.ts',
  'responsiveGrids.test.ts',
  'uiBarrel.test.ts',
  'uiBarrel.ts',
] as const;

function scopeLabelForLine(line: string): ScopeMatchLabel {
  return /\boauth\b/i.test(line) ? 'OAuth scope' : 'story scope';
}

/** Capture every scope-related match in the compliance test files with a label. */
function captureScopeMatches(): ScopeMatch[] {
  const matches: ScopeMatch[] = [];

  for (const file of COMPLIANCE_SCOPE_FILES) {
    const source = readFileSync(new URL(`./${file}`, import.meta.url), 'utf8');
    source.split(/\r?\n/).forEach((line, index) => {
      if (!/(?:scope|oauth|profile)/i.test(line)) return;
      matches.push({
        file: `apps/admin/src/compliance-tests/${file}`,
        line: index + 1,
        label: scopeLabelForLine(line),
      });
    });
  }

  return matches;
}

function assertValidScopeMatch(match: UnvalidatedScopeMatch, index: number): void {
  const identity = `scope match #${index + 1}`;

  expect(typeof match.file, `${identity} must have a file path`).toBe('string');
  expect((match.file as string).trim(), `${identity} file path must be non-empty`).not.toBe('');
  expect(typeof match.line, `${identity} must have a numeric line number`).toBe('number');
  expect(Number.isFinite(match.line), `${identity} line number must be finite`).toBe(true);
  expect(typeof match.label, `${identity} must have a label`).toBe('string');
  expect((match.label as string).trim(), `${identity} label must be non-empty`).not.toBe('');
  expect(VALID_SCOPE_LABELS, `${identity} label must be 'OAuth scope' or 'story scope'`).toContain(
    match.label
  );
}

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

  it('asserts every captured scope-related match has a file path, numeric line number, and valid label', () => {
    const matches = captureScopeMatches();

    expect(matches.length).toBeGreaterThan(0);
    matches.forEach(assertValidScopeMatch);
  });

  it('fails when a captured scope-related match lacks a file path, line number, label, or valid label', () => {
    const validMatch: UnvalidatedScopeMatch = {
      file: 'apps/admin/src/compliance-tests/example.test.ts',
      line: 1,
      label: 'story scope',
    };

    expect(() => assertValidScopeMatch(validMatch, 0)).not.toThrow();
    expect(() => assertValidScopeMatch({ ...validMatch, file: '' }, 0)).toThrow(/file path/);
    expect(() => assertValidScopeMatch({ ...validMatch, line: undefined }, 0)).toThrow(
      /line number/
    );
    expect(() => assertValidScopeMatch({ ...validMatch, line: '1' }, 0)).toThrow(/line number/);
    expect(() => assertValidScopeMatch({ ...validMatch, label: undefined }, 0)).toThrow(/label/);
    expect(() => assertValidScopeMatch({ ...validMatch, label: 'other scope' }, 0)).toThrow(
      /OAuth scope.*story scope/
    );
  });

  it('records no-analytics.test.ts and noRawFormControls.test.ts as literal file paths', () => {
    const remaining = ['no-analytics.test.ts', 'noRawFormControls.test.ts'];
    for (const file of remaining) {
      expect(COMPLIANCE_SCOPE_FILES).toContain(file);
      const recorded = COMPLIANCE_SCOPE_FILES.find((entry) => entry === file);
      expect(recorded).toBe(file);
      expect(recorded).not.toMatch(/[*?[\]{}]/);
      expect(recorded).not.toContain('/');
    }
  });

  it('contains no glob characters or directory entries in the full compliance-test list', () => {
    for (const entry of COMPLIANCE_SCOPE_FILES) {
      expect(entry).not.toMatch(/[*?[\]{}]/);
      expect(entry.endsWith('/')).toBe(false);
      expect(entry).not.toContain('/');
    }
  });

  it('records a literal compliance-test path list whose length matches the re-enumeration count', () => {
    const entries = readdirSync(new URL('./', import.meta.url), { withFileTypes: true });
    const fileNames = entries
      .filter((entry: { isFile: () => boolean }) => entry.isFile())
      .map((entry: { name: string }) => entry.name);

    expect(COMPLIANCE_SCOPE_FILES).toHaveLength(fileNames.length);
    for (const entry of COMPLIANCE_SCOPE_FILES) {
      expect(entry).not.toContain('*');
      expect(entry).not.toContain('?');
      expect(entry.endsWith('/')).toBe(false);
      expect(fileNames).toContain(entry);
    }
  });
});
