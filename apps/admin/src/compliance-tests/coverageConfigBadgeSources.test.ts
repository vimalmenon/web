// @vitest-environment node

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Verify coverage config explicitly includes badge-related sources so
 * node-environment tests do not exclude them (COM-1323).
 */
describe('vitest coverage config includes badge sources (COM-1323)', () => {
  const configPath = new URL('../../vitest.config.ts', import.meta.url);
  const configSource = readFileSync(configPath, 'utf8');

  it('coverage include list contains the Badge component source', () => {
    expect(configSource).toMatch(/src\/components\/ui\/Badge\.tsx/);
  });

  it('coverage include list contains design-tokens.ts', () => {
    expect(configSource).toMatch(/src\/styles\/design-tokens\.ts/);
  });

  it('coverage include list contains the compliance-tests badge spec file', () => {
    expect(configSource).toMatch(/src\/compliance-tests\/complianceBadge\.test\.tsx/);
  });
});
