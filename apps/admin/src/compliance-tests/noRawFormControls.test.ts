// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const src = new URL('../', import.meta.url);

function isSourcePath(path: string): boolean {
  return (
    path.endsWith('.tsx') && !path.startsWith('components/ui/') && !/\.(test|spec)\./.test(path)
  );
}

function sourcePaths(directory = ''): string[] {
  const paths: string[] = [];
  for (const entry of readdirSync(new URL(directory, src), { withFileTypes: true })) {
    const path = directory + entry.name;
    if (entry.isDirectory() && path !== 'components/ui') {
      paths.push(...sourcePaths(path + '/'));
    } else if (entry.isFile() && isSourcePath(path)) {
      paths.push(path);
    }
  }
  return paths;
}

function rawControlLines(source: string): number[] {
  return Array.from(
    source.matchAll(/<\s*select(?=[\s/>])|(?<![\w-])type\s*=\s*(["'])date\1/g),
    (match) => source.slice(0, match.index).split('\n').length
  );
}

describe('admin shared form controls', () => {
  it('uses shared controls for all dropdowns and date fields outside the UI directory', () => {
    const paths = sourcePaths();
    expect(paths.length).toBeGreaterThan(0);
    const violations = paths.flatMap((path) => {
      const source: string = readFileSync(new URL(path, src), 'utf8');
      return rawControlLines(source).map((line) => `${path}:${line}`);
    });
    expect(violations).toEqual([]);
  });

  it('detects native dropdowns and quoted date types, but allows shared controls', () => {
    expect(rawControlLines('<' + 'select\n/>')).toEqual([1]);
    expect(rawControlLines('<input\n  type' + '="date" />')).toEqual([2]);
    expect(rawControlLines("<Input type \n = 'date' />")).toEqual([1]);
    expect(rawControlLines('<Select /><DateInput /><Input type="text" />')).toEqual([]);
  });

  it('excludes UI paths and test files from the scan', () => {
    expect(isSourcePath('components/ui/index.tsx')).toBe(false);
    expect(isSourcePath('pages/Example.test.tsx')).toBe(false);
    expect(isSourcePath('pages/Example.spec.tsx')).toBe(false);
    expect(isSourcePath('pages/Example.tsx')).toBe(true);
  });

  it('confirms the feature form uses shared form controls', () => {
    const path = 'pages/FeaturesPage.tsx';
    const paths = sourcePaths();
    expect(paths).toContain(path);
    const source = readFileSync(new URL(path, src), 'utf8');
    expect(source).toContain("from '../components/ui'");
    expect(source).toMatch(/import\s*\{[^}]*ClearableInput[^}]*\}\s*from '..\/components\/ui'/s);
    expect(source).toMatch(/import\s*\{[^}]*Select[^}]*\}\s*from '..\/components\/ui'/s);
    expect(source).toMatch(/<ClearableInput[\s\S]*?\/>/);
    expect(source).toMatch(/<Select[\s\S]*?\/>/);
    expect(rawControlLines(source)).toEqual([]);
  });
});
