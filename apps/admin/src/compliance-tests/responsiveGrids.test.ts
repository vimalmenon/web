// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

function tsxFiles(directory: URL): URL[] {
  const files: URL[] = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory() && entry.name !== 'node_modules' && entry.name !== 'dist') {
      files.push(...tsxFiles(new URL(entry.name + '/', directory)));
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

function classTokens(source: string): string[] {
  return Array.from(
    source.matchAll(/(?:^|[\s"'`])(grid|(?:[a-z0-9-]+:)?grid-cols-[2-9])(?=$|[\s"'`])/g),
    ([, token]) => token
  );
}

const FEATURE_FORM_PATH = new URL('../pages/FeaturesPage.tsx', import.meta.url);

function featureFormViolations(source: string): {
  bareGridCols: string[];
  fixedPixelWidths: string[];
  nonResponsiveGridCols: string[];
  multiColumnCount: number;
} {
  const bareGridCols: string[] = [];
  const fixedPixelWidths: string[] = [];
  const nonResponsiveGridCols: string[] = [];
  let multiColumnCount = 0;
  source.split('\n').forEach((line, index) => {
    for (const match of line.matchAll(/(?:^|[\s"'`])(grid-cols-[2-9])(?=$|[\s"'`])/g)) {
      bareGridCols.push(`${index + 1}:${match[1]}`);
    }
    for (const match of line.matchAll(/(?:^|[^-])((?:min-)?w-\[[0-9][^\]]*\])/g)) {
      fixedPixelWidths.push(`${index + 1}:${match[1]}`);
    }
    const tokens = classTokens(line);
    for (const token of tokens) {
      if (token === 'grid') continue;
      multiColumnCount += 1;
      if (!/^(?:sm|md|lg|xl|2xl):grid-cols-[2-9]$/.test(token)) {
        nonResponsiveGridCols.push(`${index + 1}:${token}`);
      }
    }
  });
  return { bareGridCols, fixedPixelWidths, nonResponsiveGridCols, multiColumnCount };
}

function featureFormSource(): string {
  return readFileSync(FEATURE_FORM_PATH, 'utf8');
}

describe('admin responsive grids', () => {
  const files = tsxFiles(new URL('../', import.meta.url));

  it('has no bare grid-cols-[2-9] classes in admin TSX', () => {
    expect(files.length).toBeGreaterThan(20);

    const bare: string[] = [];
    for (const file of files) {
      const source: string = readFileSync(file, 'utf8');
      source.split('\n').forEach((line, index) => {
        for (const match of line.matchAll(/(?:^|[\s"'`])(grid-cols-[2-9])(?=$|[\s"'`])/g)) {
          bare.push(`${file.pathname}:${index + 1}:${match[1]}`);
        }
      });
    }

    expect(bare).toEqual([]);
  });

  /** Responsive columns start at sm (640px) or wider; at 375px, grid defaults to one column. */
  it('uses mobile-first responsive breakpoints for every multi-column grid', () => {
    const multiColumn: { file: string; line: number; token: string }[] = [];
    const withoutGrid: typeof multiColumn = [];

    for (const file of files) {
      const source: string = readFileSync(file, 'utf8');
      source.split('\n').forEach((line, index) => {
        const tokens = classTokens(line);
        for (const token of tokens) {
          if (token === 'grid') continue;

          const occurrence = { file: file.pathname, line: index + 1, token };
          multiColumn.push(occurrence);
          if (token.includes(':') && !tokens.includes('grid')) withoutGrid.push(occurrence);
        }
      });
    }

    expect(multiColumn.length).toBeGreaterThan(0);
    for (const { file, line, token } of multiColumn) {
      expect(token, `${file}:${line}`).toMatch(/^(?:sm|md|lg|xl|2xl):grid-cols-[2-9]$/);
    }
    expect(withoutGrid).toEqual([]);
  });

  it('covers the feature form grid layout and fails on bare grid-cols or fixed pixel widths', () => {
    const source = featureFormSource();
    expect(source.length).toBeGreaterThan(100);
    expect(source).toMatch(/\bgrid\b/);

    const result = featureFormViolations(source);
    expect(result.bareGridCols).toEqual([]);
    expect(result.fixedPixelWidths).toEqual([]);
    expect(result.nonResponsiveGridCols).toEqual([]);
    expect(result.multiColumnCount).toBeGreaterThan(0);
  });

  it('feature form scanner flags bare grid-cols, fixed pixel widths and non-responsive columns', () => {
    const violations = featureFormViolations(
      [
        '<div className="grid grid-cols-2 gap-3">',
        '<div className="w-[320px] min-w-[200px]">',
        '<div className="grid lg:grid-cols-3 md:grid-cols-2">',
        '<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">',
      ].join('\n')
    );
    expect(violations.bareGridCols).toEqual(['1:grid-cols-2']);
    expect(violations.fixedPixelWidths).toEqual(['2:w-[320px]', '2:min-w-[200px]']);
    expect(violations.nonResponsiveGridCols).toEqual(['1:grid-cols-2']);
    expect(violations.multiColumnCount).toBe(5);
  });
});
