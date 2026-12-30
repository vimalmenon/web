// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { readFileSync, readdirSync } from 'node:fs';
// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { join } from 'node:path';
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

describe('uiBarrel guard', () => {
  it('resides under src/compliance-tests/', () => {
    const resolvedPath = new URL('./uiBarrel.ts', import.meta.url).pathname;

    expect(resolvedPath).toContain('compliance-tests/');
  });

  it('is not imported by any non-test source file', () => {
    const srcDir = join(__dirname, '..');
    const complianceTestsDir = join(__dirname);

    const importPatterns = [
      /from\s+['"]\.\/uiBarrel['"]/,
      /from\s+['"]compliance-tests\/uiBarrel['"]/,
      /from\s+['"]\.\.\/compliance-tests\/uiBarrel['"]/,
      /from\s+['"]\.\.\/\.\.\/compliance-tests\/uiBarrel['"]/,
      /import\s*\(\s*['"]\.\/uiBarrel['"]\s*\)/,
      /import\s*\(\s*['"]compliance-tests\/uiBarrel['"]\s*\)/,
      /import\s*\(\s*['"]\.\.\/compliance-tests\/uiBarrel['"]\s*\)/,
    ];

    function walk(dir: string): string[] {
      const entries = readdirSync(dir, { withFileTypes: true }) as Array<{
        name: string;
        isFile: () => boolean;
        isDirectory: () => boolean;
      }>;
      const files: string[] = [];

      for (const entry of entries) {
        const fullPath = join(dir, entry.name);

        if (entry.isDirectory()) {
          if (fullPath === complianceTestsDir) continue;
          files.push(...walk(fullPath));
        } else if (entry.isFile()) {
          if (/\.(test|spec)\.(ts|tsx)$/.test(entry.name)) continue;
          if (!/\.(ts|tsx)$/.test(entry.name)) continue;
          files.push(fullPath);
        }
      }

      return files;
    }

    const sourceFiles = walk(srcDir);
    const violatingFiles: string[] = [];

    for (const file of sourceFiles) {
      const content = readFileSync(file, 'utf8') as string;
      for (const pattern of importPatterns) {
        if (pattern.test(content)) {
          violatingFiles.push(file);
          break;
        }
      }
    }

    expect(
      violatingFiles,
      `uiBarrel.ts must not be imported by production source files. Found imports in: ${violatingFiles.join(', ')}`
    ).toEqual([]);
  });
});
