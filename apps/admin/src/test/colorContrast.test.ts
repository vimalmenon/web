// @ts-expect-error The admin app does not include Node typings; these are test-only imports.
import fs from 'node:fs';
// @ts-expect-error The admin app does not include Node typings; these are test-only imports.
import path from 'node:path';
// @ts-expect-error The admin app does not include Node typings; these are test-only imports.
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const srcRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

type Rgb = [number, number, number];

function readSource(file: string): string {
  return fs.readFileSync(path.resolve(srcRoot, file), 'utf8');
}

function parseTheme(css: string, selector: RegExp): Map<string, Rgb> {
  const match = css.match(selector);
  if (!match) throw new Error(`Missing theme block ${selector}`);
  const tokens = new Map<string, Rgb>();
  for (const [, name, r, g, b] of match[1].matchAll(
    /--([\w-]+):\s*rgb\((\d+)\s+(\d+)\s+(\d+)\);/g
  )) {
    tokens.set(name, [Number(r), Number(g), Number(b)]);
  }
  return tokens;
}

function linearChannel(value: number): number {
  const channel = value / 255;
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function luminance([r, g, b]: Rgb): number {
  return 0.2126 * linearChannel(r) + 0.7152 * linearChannel(g) + 0.0722 * linearChannel(b);
}

function contrastRatio(first: Rgb, second: Rgb): number {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Composite a translucent foreground (e.g. bg-primary/5) over a solid background. */
function blend(foreground: Rgb, background: Rgb, alpha: number): Rgb {
  return [
    Math.round(foreground[0] * alpha + background[0] * (1 - alpha)),
    Math.round(foreground[1] * alpha + background[1] * (1 - alpha)),
    Math.round(foreground[2] * alpha + background[2] * (1 - alpha)),
  ];
}

const css = readSource('index.css');
const themes = {
  light: parseTheme(css, /:root\s*\{([\s\S]*?)\}/),
  dark: parseTheme(css, /\.dark\s*\{([\s\S]*?)\}/),
} as const;

function token(theme: keyof typeof themes, name: string): Rgb {
  const rgb = themes[theme].get(name);
  if (!rgb) throw new Error(`Missing RGB token --${name} in ${theme} theme`);
  return rgb;
}

const textTokens = [
  'foreground',
  'muted-foreground',
  'primary',
  'accent',
  'info',
  'success',
  'success-dark',
  'warning',
  'danger',
  'placeholder',
  'badge-neutral',
  'badge-info',
  'badge-success',
  'badge-warning',
  'badge-danger',
];

const surfaceTokens = ['background', 'card', 'secondary'];

describe.each(['light', 'dark'] as const)('%s theme WCAG 2.1 AA contrast', (theme) => {
  it('keeps all normal text tokens >= 4.5:1 on every surface', () => {
    for (const text of textTokens) {
      for (const surface of surfaceTokens) {
        const ratio = contrastRatio(token(theme, text), token(theme, surface));
        expect(
          ratio,
          `${theme}: --${text} on --${surface} = ${ratio.toFixed(2)}:1`
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('keeps large text tokens >= 3:1 on every surface', () => {
    for (const text of ['foreground', 'primary', 'danger', 'success', 'warning']) {
      for (const surface of surfaceTokens) {
        const ratio = contrastRatio(token(theme, text), token(theme, surface));
        expect(
          ratio,
          `${theme}: large --${text} on --${surface} = ${ratio.toFixed(2)}:1`
        ).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('keeps foreground text on solid semantic fills >= 4.5:1', () => {
    const pairs: [string, string][] = [
      ['primary-foreground', 'primary'],
      ['accent-foreground', 'accent'],
      ['destructive-foreground', 'destructive'],
      ['card-foreground', 'card'],
      ['popover-foreground', 'popover'],
      ['secondary-foreground', 'secondary'],
    ];
    for (const [foreground, background] of pairs) {
      const ratio = contrastRatio(token(theme, foreground), token(theme, background));
      expect(
        ratio,
        `${theme}: --${foreground} on --${background} = ${ratio.toFixed(2)}:1`
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('keeps every badge tone >= 4.5:1 (exceeds the 3:1 badge criterion)', () => {
    const badgePairs: [string, string][] = [
      ['badge-neutral', 'card'],
      ['primary', 'primary'],
      ['badge-info', 'accent'],
      ['badge-success', 'success'],
      ['badge-warning', 'warning'],
      ['badge-danger', 'danger'],
    ];
    for (const [text, tone] of badgePairs) {
      const background =
        tone === 'card'
          ? token(theme, 'card')
          : blend(token(theme, tone), token(theme, 'card'), 0.05);
      const ratio = contrastRatio(token(theme, text), background);
      expect(
        ratio,
        `${theme}: badge --${text} on --${tone}/5 = ${ratio.toFixed(2)}:1`
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('keeps tinted semantic panels >= 4.5:1', () => {
    const panels: [string, string, number][] = [
      ['primary', 'primary', 0.05],
      ['accent', 'accent', 0.05],
      ['info', 'accent', 0.1],
      ['success-dark', 'success', 0.1],
      ['warning', 'warning', 0.1],
      ['danger', 'danger', 0.1],
    ];
    for (const [text, tone, alpha] of panels) {
      const background = blend(token(theme, tone), token(theme, 'card'), alpha);
      const ratio = contrastRatio(token(theme, text), background);
      expect(
        ratio,
        `${theme}: --${text} on --${tone}/${Math.round(alpha * 100)}% = ${ratio.toFixed(2)}:1`
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('keeps non-text UI boundaries >= 3:1', () => {
    for (const boundary of ['border', 'input']) {
      for (const surface of ['background', 'card']) {
        const ratio = contrastRatio(token(theme, boundary), token(theme, surface));
        expect(
          ratio,
          `${theme}: --${boundary} on --${surface} = ${ratio.toFixed(2)}:1`
        ).toBeGreaterThanOrEqual(3);
      }
    }
    for (const border of ['primary', 'accent', 'info', 'success', 'warning', 'danger']) {
      const ratio = contrastRatio(token(theme, border), token(theme, 'card'));
      expect(
        ratio,
        `${theme}: tone border --${border} on --card = ${ratio.toFixed(2)}:1`
      ).toBeGreaterThanOrEqual(3);
    }
  });
});

function collectSourceFiles(directory: string): string[] {
  const skipped = new Set([
    'node_modules',
    '.next',
    'dist',
    'test',
    'test-utils',
    'compliance-tests',
    'mocks',
    '__snapshots__',
  ]);
  const files: string[] = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (skipped.has(entry.name)) continue;
    const filePath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(filePath));
    } else if (
      entry.isFile() &&
      /\.(?:tsx?|css)$/.test(entry.name) &&
      !/\.(?:test|spec)\.(?:tsx?)$/.test(entry.name)
    ) {
      files.push(filePath);
    }
  }
  return files;
}

describe('contrast regression guard', () => {
  it('forbids hardcoded low-contrast palette utilities and raw colour values', () => {
    const violations: string[] = [];
    const paletteUtility =
      /\b(?:text|bg|border|ring|fill|stroke|placeholder)-(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone)-\d+/g;

    for (const file of collectSourceFiles(srcRoot)) {
      const relative = path.relative(srcRoot, file).split(path.sep).join('/');
      if (relative === 'index.css') continue;
      const source = fs.readFileSync(file, 'utf8');
      const lines = source.split(/\r?\n/);
      lines.forEach((line: string, index: number) => {
        const location = `${relative}:${index + 1}`;
        if (/\b(?:text|bg)-white\b/.test(line)) {
          violations.push(`${location} hardcoded white background/text colour`);
        }
        for (const match of line.matchAll(paletteUtility)) {
          violations.push(`${location} hardcoded palette colour "${match[0]}"`);
        }
        if (/#[0-9a-fA-F]{3,8}\b/.test(line)) {
          violations.push(`${location} hardcoded hex colour`);
        }
        if (/\b(?:rgb|rgba|hsl|hsla)\(/.test(line)) {
          violations.push(`${location} hardcoded rgb/hsl colour`);
        }
      });
    }

    expect(violations).toEqual([]);
  });
});
