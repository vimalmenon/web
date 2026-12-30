// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as direct from '../components/ui/index';
import * as barrel from './uiBarrel';

const SHARED_BARREL_EXPORTS = [
  'Badge',
  'Button',
  'Card',
  'EmptyNote',
  'ErrorNote',
  'PageHeader',
  'PONav',
  'Skeleton',
  'SummaryBlock',
] as const;

function sortedNames(names: readonly string[]): string[] {
  return [...names].sort((left, right) => left.toLowerCase().localeCompare(right.toLowerCase()));
}

function shimExportNames(): string[] {
  const source: string = readFileSync(new URL('./uiBarrel.ts', import.meta.url), 'utf8');
  const match = source.match(/export\s*\{([^}]*)\}\s*from\s*['"]\.\.\/components\/ui\/index['"];?/);
  expect(match, 'uiBarrel.ts must re-export from ../components/ui/index').not.toBeNull();
  return match![1]
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean);
}

describe('compliance UI barrel', () => {
  it.each(SHARED_BARREL_EXPORTS)('re-exports the shared %s component', (name) => {
    expect(barrel[name]).toBeDefined();
    expect(barrel[name]).toBe(direct[name]);
  });

  it('keeps the Badge export present and sorted after interactive-mode changes', () => {
    const names = shimExportNames();

    expect(names).toContain('Badge');
    expect(names.filter((name) => name === 'Badge')).toHaveLength(1);
    expect(names).toEqual(sortedNames(names));
    expect(barrel.Badge).toBe(direct.Badge);
  });

  it('re-exports the shared ui barrel exports in sorted order without missing or extra names', () => {
    const names = shimExportNames();

    expect(names).toEqual([...SHARED_BARREL_EXPORTS]);
    expect(names).toEqual(sortedNames(names));
    expect(sortedNames(Object.keys(barrel))).toEqual([...SHARED_BARREL_EXPORTS]);

    for (const name of names) {
      expect(direct).toHaveProperty(name);
      expect(barrel[name as keyof typeof barrel]).toBe(direct[name as keyof typeof direct]);
    }
  });
});
