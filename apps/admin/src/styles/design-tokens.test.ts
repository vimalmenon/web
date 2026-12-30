// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { badgeToneTokens, colors } from './design-tokens';

const TONES = ['neutral', 'info', 'success', 'warning', 'danger'] as const;

describe('badge tone design tokens (COM-1319)', () => {
  it('defines an explicit text and background token for every badge tone', () => {
    for (const tone of TONES) {
      const key = `badge-${tone}` as const;
      const pair = badgeToneTokens[key];
      expect(pair, `${key} token pair`).toBeDefined();
      expect(typeof pair.text).toBe('string');
      expect(typeof pair.background).toBe('string');
      expect(pair.text.length).toBeGreaterThan(0);
      expect(pair.background.length).toBeGreaterThan(0);
      expect(pair.text).toContain('var(--badge-');
      expect(colors[`${key}-text`]).toBe(pair.text);
      expect(colors[`${key}-background`]).toBe(pair.background);
    }
  });

  it('keeps existing badge-* color tokens exported and unchanged in shape', () => {
    const expectedExisting = {
      'badge-neutral': 'var(--badge-neutral)',
      'badge-info': 'var(--badge-info)',
      'badge-success': 'var(--badge-success)',
      'badge-warning': 'var(--badge-warning)',
      'badge-danger': 'var(--badge-danger)',
    } as const;

    for (const [key, value] of Object.entries(expectedExisting)) {
      expect(colors[key as keyof typeof colors]).toBe(value);
    }
  });

  it('introduces no hard-coded hex colour values for badge tokens', () => {
    const source = readFileSync(new URL('./design-tokens.ts', import.meta.url), 'utf8');
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    for (const tone of TONES) {
      const pair = badgeToneTokens[`badge-${tone}`];
      expect(pair.text).not.toMatch(/#[0-9a-fA-F]{3,8}/);
      expect(pair.background).not.toMatch(/#[0-9a-fA-F]{3,8}/);
    }
  });
});
