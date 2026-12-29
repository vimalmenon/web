// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');
const focusRingSource = readFileSync(new URL('../lib/focusRing.ts', import.meta.url), 'utf8');

describe('focusRing design token (COM-55)', () => {
  it('defines the --focus-ring token for light and dark themes', () => {
    expect(css).toContain('--focus-ring: var(--ring);');
    expect(css.match(/--focus-ring: var\(--ring\);/g)?.length).toBe(2);
  });

  it('applies the focusRing token to all interactive element selectors', () => {
    for (const selector of [
      'a,',
      'button,',
      "[role='button'],",
      "[role='link'],",
      "[role='menuitem'],",
      "[role='option'],",
      "[role='tab'],",
      "[role='checkbox'],",
      "[role='switch'],",
      'input,',
      'select,',
      'textarea,',
      'summary,',
      "[tabindex]:not([tabindex='-1'])",
    ]) {
      expect(css).toContain(selector);
    }
    expect(css).toContain('outline: 2px solid var(--focus-ring);');
    expect(css).toContain('outline-offset: 2px;');
  });

  it('exports the standardized focusRing class token', () => {
    expect(focusRingSource).toContain(
      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'
    );
  });
});
