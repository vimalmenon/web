// @ts-expect-error The admin app does not include Node typings; these are test-only imports.
import fs from 'node:fs';
// @ts-expect-error The admin app does not include Node typings; these are test-only imports.
import path from 'node:path';
// @ts-expect-error The admin app does not include Node typings; these are test-only imports.
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const srcRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function readSource(file: string): string {
  return fs.readFileSync(path.resolve(srcRoot, file), 'utf8');
}

it('gives route pages a heading without duplicating PageHeader', () => {
  const app = readSource('App.tsx');
  const imports = new Map<string, string>();
  for (const [, defaultName, namedName, file] of app.matchAll(
    /^import\s+(?:(\w+)|\{\s*(\w+)\s*\})\s+from\s+['"](\.\/(?:pages|components)\/[^'"]+)['"]/gm
  )) {
    imports.set(defaultName ?? namedName, `${file}.tsx`);
  }

  const pages = new Set<string>();
  for (
    const [, component] of app.matchAll(
      /<Route\s+path=(?:["'][^"']+["']|{[^}]+})\s+element=\{\s*<(\w+)/g,
    )
  ) {
    if (component === 'Navigate') continue;
    const file = imports.get(component);
    if (!file) throw new Error(`No route page import found for ${component}`);
    pages.add(file);
  }

  expect(pages.size).toBeGreaterThanOrEqual(30);
  for (const file of pages) {
    const source = readSource(file);
    if (/<(?:PageHeader|AdminPageShell|PageShell)\b/.test(source)) {
      expect(source, file).not.toMatch(/<h1\b/);
    } else {
      expect(source, file).toMatch(/<h1\b/);
    }
  }
});

it('keeps the header, navigation and main landmarks in the shell without an h1', () => {
  const shell = readSource('components/AppShell.tsx');
  expect(shell).toMatch(/<header\b/);
  expect(shell).toMatch(/<nav\b/);
  expect(shell).toMatch(/<main\b/);
  expect(shell).not.toMatch(/<h1\b/);
});

function linearChannel(value: string): number {
  const channel = Number(value) / 255;
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

it('meets WCAG contrast thresholds for the admin palette', () => {
  const css = readSource('index.css');
  const luminance = new Map<string, number>();
  for (const [, name, red, green, blue] of css.matchAll(
    /--color-([\w-]+):\s*rgb\((\d+)\s+(\d+)\s+(\d+)\);/g
  )) {
    luminance.set(
      name,
      0.2126 * linearChannel(red) + 0.7152 * linearChannel(green) + 0.0722 * linearChannel(blue)
    );
  }

  function getLuminance(token: string): number {
    const value = luminance.get(token);
    if (value === undefined) throw new Error(`Missing RGB palette token: --color-${token}`);
    return value;
  }

  function expectContrast(first: string, second: string, minimum: number): void {
    const a = getLuminance(first);
    const b = getLuminance(second);
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    expect(ratio, `${first} against ${second}`).toBeGreaterThanOrEqual(minimum);
  }

  const textTokens = [
    'foreground',
    'muted',
    'primary',
    'accent',
    'info',
    'success',
    'success-dark',
    'warning',
    'danger',
  ];
  for (const text of textTokens) {
    for (const background of ['background', 'surface', 'surface-muted']) {
      expectContrast(text, background, 4.5);
    }
  }
  expectContrast('border', 'surface', 3);
  expectContrast('border', 'background', 3);
  expectContrast('primary-foreground', 'primary', 4.5);
});
