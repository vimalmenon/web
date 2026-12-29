// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const EVIDENCE_FILE = new URL('../../compliance-evidence.txt', import.meta.url);
const VITEST_HEADER = /^## Vitest Evidence\b/gm;
const GREP_HEADER = /^## Grep Evidence\b/gm;

function countHeaders(content: string, pattern: RegExp): number {
  return (content.match(pattern) ?? []).length;
}

function assertSingleEvidenceSections(content: string): void {
  expect(countHeaders(content, VITEST_HEADER), 'expected exactly one vitest section header').toBe(
    1
  );
  expect(countHeaders(content, GREP_HEADER), 'expected exactly one grep section header').toBe(1);
}

/**
 * Extract the grep section body from the combined evidence content.
 * Returns the text between the `## Grep Evidence` header and the next
 * top-level section (a line starting with `## ` or `=== `) or end of string.
 */
function extractGrepSection(content: string): string {
  const grepHeaderMatch = /^## Grep Evidence\b.*$/gm.exec(content);
  if (!grepHeaderMatch) return '';
  const start = grepHeaderMatch.index + grepHeaderMatch[0].length;
  const rest = content.slice(start);
  // Next section starts with `## ` or `=== ` at the beginning of a line
  const nextSection = rest.search(/^#{2,}\s|^===/m);
  return nextSection === -1 ? rest : rest.slice(0, nextSection);
}

/**
 * Extract grep match lines from the grep section.
 * Grep match lines have the format `src/compliance-tests/<file>:<content>`.
 * They are the output of `grep -r 'node:fs' src/compliance-tests | LC_ALL=C sort`.
 */
function extractGrepMatchLines(grepSection: string): string[] {
  const lines = grepSection.split('\n');
  const matchLines: string[] = [];
  let inGrepBlock = false;

  for (const line of lines) {
    // Detect the start of the grep command block
    if (line.includes("grep -r 'node:fs' src/compliance-tests")) {
      inGrepBlock = true;
      continue;
    }
    // A new command block ($ prefix) or section header ends the grep block
    if (inGrepBlock && (line.startsWith('$ ') || line.startsWith('## '))) {
      inGrepBlock = false;
      continue;
    }
    if (inGrepBlock && line.startsWith('src/compliance-tests/')) {
      matchLines.push(line);
    }
  }
  return matchLines;
}

/**
 * Extract the file path from a grep match line.
 * Format: `src/compliance-tests/<file>:<rest>` — the path is everything
 * before the first colon.
 */
function extractFilePathFromGrepLine(line: string): string {
  const colonIndex = line.indexOf(':');
  return colonIndex === -1 ? line : line.slice(0, colonIndex);
}

/**
 * Assert that grep match lines are in deterministic LC_ALL=C sorted order.
 */
function assertGrepLinesSorted(matchLines: string[]): void {
  const sorted = [...matchLines].sort((a, b) => {
    // LC_ALL=C sort: byte-wise comparison
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
      if (a.charCodeAt(i) !== b.charCodeAt(i)) {
        return a.charCodeAt(i) - b.charCodeAt(i);
      }
    }
    return a.length - b.length;
  });
  expect(matchLines).toEqual(sorted);
}

/**
 * Assert that every grep match line references a compliance-tests source file.
 */
function assertGrepLinesReferenceComplianceTests(matchLines: string[]): void {
  for (const line of matchLines) {
    expect(
      line.startsWith('src/compliance-tests/'),
      `grep match line must reference a compliance-tests source, got: ${line}`
    ).toBe(true);
  }
}

describe('combined compliance evidence file', () => {
  it('contains exactly one vitest section header and exactly one grep section header', () => {
    const content: string = readFileSync(EVIDENCE_FILE, 'utf8');
    assertSingleEvidenceSections(content);
  });

  it('fails when either section header is missing or duplicated', () => {
    expect(() => assertSingleEvidenceSections('## Grep Evidence\n')).toThrow(
      /vitest section header/
    );
    expect(() => assertSingleEvidenceSections('## Vitest Evidence\n')).toThrow(
      /grep section header/
    );
    expect(() =>
      assertSingleEvidenceSections('## Vitest Evidence\n## Vitest Evidence\n## Grep Evidence\n')
    ).toThrow(/vitest section header/);
    expect(() =>
      assertSingleEvidenceSections('## Vitest Evidence\n## Grep Evidence\n## Grep Evidence\n')
    ).toThrow(/grep section header/);
  });

  describe('grep section match ordering', () => {
    it('extracts grep match lines from the grep section and asserts they are deterministically sorted', () => {
      const content: string = readFileSync(EVIDENCE_FILE, 'utf8');
      const grepSection = extractGrepSection(content);
      const matchLines = extractGrepMatchLines(grepSection);

      // There should be at least some grep match lines
      expect(matchLines.length, 'expected at least one grep match line').toBeGreaterThan(0);

      // Assert sorted order (LC_ALL=C byte-wise)
      assertGrepLinesSorted(matchLines);
    });

    it('asserts each grep match path references a compliance-tests source', () => {
      const content: string = readFileSync(EVIDENCE_FILE, 'utf8');
      const grepSection = extractGrepSection(content);
      const matchLines = extractGrepMatchLines(grepSection);

      assertGrepLinesReferenceComplianceTests(matchLines);

      // Also verify the extracted file paths are well-formed
      for (const line of matchLines) {
        const filePath = extractFilePathFromGrepLine(line);
        expect(filePath).toMatch(/^src\/compliance-tests\/.+\.\w+$/);
      }
    });

    it('fails when grep lines are out of sorted order', () => {
      const outOfOrder = [
        "src/compliance-tests/complianceReuse.test.ts:import { readdirSync, readFileSync } from 'node:fs';",
        "src/compliance-tests/complianceBadge.test.tsx:import { readFileSync } from 'node:fs';",
      ];
      expect(() => assertGrepLinesSorted(outOfOrder)).toThrow();
    });

    it('fails when a grep line does not reference a compliance-tests source', () => {
      const badLine = ["src/other/file.ts:import { readFileSync } from 'node:fs';"];
      expect(() => assertGrepLinesReferenceComplianceTests(badLine)).toThrow(
        /must reference a compliance-tests source/
      );
    });

    it('extractGrepSection returns empty when no grep header exists', () => {
      expect(extractGrepSection('## Vitest Evidence\nsome content')).toBe('');
    });

    it('extractGrepMatchLines returns empty for a section with no grep command', () => {
      const section =
        'Exit code: 0\n\n$ find src/compliance-tests -type f | LC_ALL=C sort\nsrc/compliance-tests/file.ts\n';
      expect(extractGrepMatchLines(section)).toEqual([]);
    });
  });
});
