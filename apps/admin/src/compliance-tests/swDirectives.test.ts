// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { readFileSync } from 'node:fs';
// @ts-expect-error Node typings not available in admin app.
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const SW_TEST_PATH = fileURLToPath(new URL('../sw.test.ts', import.meta.url));
const SW_TEST_SOURCE = readFileSync(SW_TEST_PATH, 'utf8');

describe('sw.test.ts node-environment directives (COM-2221)', () => {
  it('contains the // @vitest-environment node directive', () => {
    expect(SW_TEST_SOURCE).toContain('// @vitest-environment node');
  });

  it('contains the @ts-expect-error test-only Node import comment', () => {
    expect(SW_TEST_SOURCE).toContain('@ts-expect-error');
  });
});
