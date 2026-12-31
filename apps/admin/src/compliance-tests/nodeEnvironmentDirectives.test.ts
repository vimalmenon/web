// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { readFileSync } from 'node:fs';
// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Guard test (COM-2221): asserts that sw.test.ts contains the required
 * node-environment directives — the `// @vitest-environment node` directive
 * immediately followed by the `@ts-expect-error` test-only Node import comment.
 *
 * This ensures the service worker test file follows the same pattern as other
 * node-environment tests (complianceTestFilePaths.ts, baselineArtifactGuard.test.ts, etc.)
 * where Node imports are explicitly marked as test-only to avoid type errors
 * in the admin app (which has no Node typings).
 */

const SW_TEST_PATH = fileURLToPath(new URL('../sw.test.ts', import.meta.url));
const SW_TEST_CONTENT = readFileSync(SW_TEST_PATH, 'utf-8');

describe('sw.test.ts node-environment directives (COM-2221)', () => {
  it('asserts sw.test.ts contains the @vitest-environment node directive', () => {
    expect(SW_TEST_CONTENT).toContain('// @vitest-environment node');
  });

  it('asserts sw.test.ts contains the @ts-expect-error test-only Node import comment', () => {
    expect(SW_TEST_CONTENT).toContain('@ts-expect-error');
    expect(SW_TEST_CONTENT).toMatch(/@ts-expect-error.*Node.*test-only/i);
  });

  it('asserts the directives appear in the correct order (environment directive before ts-expect-error)', () => {
    const envDirectiveIndex = SW_TEST_CONTENT.indexOf('// @vitest-environment node');
    const tsExpectErrorIndex = SW_TEST_CONTENT.indexOf('@ts-expect-error');

    expect(envDirectiveIndex).toBeGreaterThanOrEqual(0);
    expect(tsExpectErrorIndex).toBeGreaterThanOrEqual(0);
    expect(envDirectiveIndex).toBeLessThan(tsExpectErrorIndex);
  });
});
