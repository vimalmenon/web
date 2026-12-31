// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const swSource = readFileSync(new URL('../sw.test.ts', import.meta.url), 'utf8');

describe('sw.test.ts node-environment directives (COM-2221)', () => {
  it('contains the @vitest-environment node directive', () => {
    expect(swSource).toContain('// @vitest-environment node');
  });

  it('contains the @ts-expect-error test-only Node import comment', () => {
    expect(swSource).toContain(
      '// @ts-expect-error The admin app does not include Node typings; this is a test-only import.'
    );
  });

  it('has the directive immediately followed by the @ts-expect-error comment', () => {
    const lines = swSource.split('\n');
    let foundDirective = false;
    let foundCommentAfterDirective = false;

    for (let i = 0; i < lines.length; i++) {
      if (lines[i].trim() === '// @vitest-environment node') {
        foundDirective = true;
        // Check the next non-empty line for the @ts-expect-error comment
        for (let j = i + 1; j < lines.length; j++) {
          const nextLine = lines[j].trim();
          if (nextLine === '') continue; // skip blank lines
          if (
            nextLine ===
            '// @ts-expect-error The admin app does not include Node typings; this is a test-only import.'
          ) {
            foundCommentAfterDirective = true;
          }
          break; // only check the first non-empty line after the directive
        }
        break;
      }
    }

    expect(foundDirective).toBe(true);
    expect(foundCommentAfterDirective).toBe(true);
  });
});
