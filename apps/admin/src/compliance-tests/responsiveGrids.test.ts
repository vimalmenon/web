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
});
