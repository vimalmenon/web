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
});
