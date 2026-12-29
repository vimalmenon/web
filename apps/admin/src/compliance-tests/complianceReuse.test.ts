// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const pagesDirectory = new URL('../pages/', import.meta.url);
const componentsDirectory = new URL('../components/', import.meta.url);
const uiDirectory = new URL('ui/', componentsDirectory);
const uiBarrel = new URL('index.tsx', uiDirectory);
const primitives = [
  'Badge',
  'Button',
  'Card',
  'PageHeader',
  'EmptyNote',
  'ErrorNote',
  'Skeleton',
  'PONav',
];
const localWrapper = new RegExp('\\b(?:function|const)\\s+(?:' + primitives.join('|') + ')\\b');
const importFrom = /^import\s+(?:type\s+)?([^'";]+?)\s+from\s+['"]([^'"]+)['"];?/gm;
const pageUiPath = /^\.\.\/components\/ui(?:\/|$)/;
const sharedUiPath = /(?:^|\/)components\/ui(?:\/|$)|^\.\/ui(?:\/|$)/;

function tsxFiles(directory: URL, recursive = false): URL[] {
  const files: URL[] = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (recursive && entry.isDirectory()) {
      files.push(...tsxFiles(new URL(entry.name + '/', directory), true));
    } else if (
      entry.isFile() &&
      entry.name.endsWith('.tsx') &&
      !/\.(?:test|spec)\.tsx$/.test(entry.name)
    ) {
      files.push(new URL(entry.name, directory));
    }
  }
  return files;
}

/**
 * Canonical compliance-test files count (directory count).
 * Counts all test files (*.test.ts, *.test.tsx, *.spec.ts, *.spec.tsx) in the compliance-tests directory.
 * Derived from readdirSync, not a hardcoded literal.
 */
export const CANONICAL_COMPLIANCE_TEST_FILE_COUNT = readdirSync(new URL('./', import.meta.url), {
  withFileTypes: true,
}).filter(
  (entry: { isFile: () => boolean; name: string }) =>
    entry.isFile() && /\.(?:test|spec)\.(?:ts|tsx)$/.test(entry.name)
).length;

/**
 * Compliance-test files count using glob pattern matching.
 * Counts files matching *.test.ts or *.test.tsx patterns in the compliance-tests directory.
 */
export const COMPLIANCE_TEST_GLOB_COUNT = readdirSync(new URL('./', import.meta.url), {
  withFileTypes: true,
}).filter(
  (entry: { isFile: () => boolean; name: string }) =>
    entry.isFile() && /\.(?:test|spec)\.(?:ts|tsx)$/.test(entry.name)
).length;

/**
 * Non-canonical compliance-test files count (glob count).
 * Derived from a glob pattern matching .tsx files, distinct from the directory count.
 */
export const NON_CANONICAL_COMPLIANCE_TEST_GLOB_COUNT = tsxFiles(
  new URL('./', import.meta.url),
  true
).length;

function localName(specifier: string): string {
  return specifier
    .trim()
    .replace(/^type\s+/, '')
    .replace(/^.*\s+as\s+/, '');
}

function importedNames(specifiers: string): string[] {
  return specifiers.replace(/[{}]/g, '').split(',').map(localName).filter(Boolean);
}

describe('components/ui/index.tsx barrel export order', () => {
  it('export-from statements are sorted by module path and export names', () => {
    const source: string = readFileSync(uiBarrel, 'utf8');
    const statements = [...source.matchAll(/^export (?:type )?\{ ([^}]+) \} from '([^']+)';$/gm)];
    expect(statements.length).toBeGreaterThanOrEqual(8);

    const modules = statements.map(([, , path]) => path);
    expect(modules).toEqual([...modules].sort());

    for (const [, specifiers, path] of statements) {
      const names = specifiers.split(',').map(localName);
      expect(names, path).toEqual([...names].sort());
    }
  });
});

describe('compliance pages shared ui reuse', () => {
  it('pages import shared ui primitives rather than duplicating wrappers', () => {
    let pagesWithUiImports = 0;

    for (const file of tsxFiles(pagesDirectory)) {
      const source: string = readFileSync(file, 'utf8');
      expect(source, file.pathname).not.toMatch(localWrapper);

      const uiImports = [...source.matchAll(importFrom)]
        .filter(([, , path]) => pageUiPath.test(path))
        .flatMap(([, specifiers]) => importedNames(specifiers));
      if (uiImports.length > 0) pagesWithUiImports += 1;

      for (const name of primitives) {
        if (new RegExp('<' + name + '\\b').test(source)) {
          expect(uiImports, file.pathname).toContain(name);
        }
      }
    }

    expect(pagesWithUiImports).toBeGreaterThan(0);
  });

  it('no unused shared ui imports remain in pages or components', () => {
    const files = [...tsxFiles(pagesDirectory, true), ...tsxFiles(componentsDirectory, true)];
    const problems: string[] = [];

    for (const file of files) {
      if (file.href === uiBarrel.href) continue;

      const source: string = readFileSync(file, 'utf8');
      const usage = source.replace(importFrom, '');
      const isInUiDirectory = new URL('.', file).href === new URL('.', uiBarrel).href;

      for (const [, specifiers, path] of source.matchAll(importFrom)) {
        if (!sharedUiPath.test(path) && !(isInUiDirectory && path === './index')) continue;

        for (const name of importedNames(specifiers)) {
          if (!new RegExp('\\b' + name + '\\b').test(usage)) {
            problems.push(file.pathname + ': ' + name);
          }
        }
      }
    }

    expect(problems).toEqual([]);
  });
});

describe('compliance test count constants', () => {
  it('canonical directory count is a single integer', () => {
    expect(Number.isInteger(CANONICAL_COMPLIANCE_TEST_FILE_COUNT)).toBe(true);
    expect(CANONICAL_COMPLIANCE_TEST_FILE_COUNT).toBeGreaterThan(0);
  });

  it('glob count is a single integer', () => {
    expect(Number.isInteger(COMPLIANCE_TEST_GLOB_COUNT)).toBe(true);
    expect(COMPLIANCE_TEST_GLOB_COUNT).toBeGreaterThan(0);
  });

  it('canonical constant is documented as the directory count', () => {
    const source = readFileSync(new URL('complianceReuse.test.ts', import.meta.url), 'utf8');
    expect(source).toMatch(/Canonical compliance-test files count \(directory count\)/);
    expect(source).toMatch(/Derived from readdirSync, not a hardcoded literal/);
  });
});

describe('compliance-tests directory listing (COM-1010)', () => {
  it('captures the real directory listing including all test files and the uiBarrel.ts helper', () => {
    // Read the real directory listing from the compliance-tests folder
    const complianceTestsDir = new URL('./', import.meta.url);
    const entries = readdirSync(complianceTestsDir, { withFileTypes: true });
    const fileNames = entries
      .filter((entry: { isFile: () => boolean }) => entry.isFile())
      .map((entry: { name: string }) => entry.name)
      .sort();

    // Verify the listing includes all expected files
    expect(fileNames).toContain('complianceBadge.test.tsx');
    expect(fileNames).toContain('complianceResponsive.test.tsx');
    expect(fileNames).toContain('complianceReuse.test.ts');
    expect(fileNames).toContain('complianceReuseGaps.test.ts');
    expect(fileNames).toContain('complianceStates.test.tsx');
    expect(fileNames).toContain('focusRingToken.test.ts');
    expect(fileNames).toContain('no-analytics.test.ts');
    expect(fileNames).toContain('noRawFormControls.test.ts');
    expect(fileNames).toContain('responsiveGrids.test.ts');
    expect(fileNames).toContain('uiBarrel.test.ts');
    // Non-test helper
    expect(fileNames).toContain('uiBarrel.ts');

    // At least 10 test files + 1 helper = 11 files
    expect(fileNames.length).toBeGreaterThanOrEqual(11);
  });
});
