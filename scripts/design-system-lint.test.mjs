import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  buildStories,
  collectViolations,
  DESIGN_TOKENS,
  RULES,
} from './design-system-lint.mjs';

const script = fileURLToPath(new URL('./design-system-lint.mjs', import.meta.url));
const ruleNames = RULES.map((rule) => rule.name);

function withTempFile(contents, callback) {
  const dir = mkdtempSync(join(tmpdir(), 'design-system-lint-'));
  const file = join(dir, 'component.tsx');
  writeFileSync(file, contents);
  try {
    return callback(dir, file);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function runCli(args) {
  return spawnSync(process.execPath, [script, ...args], {
    encoding: 'utf8',
  });
}

test('exposes the design token scales from the story', () => {
  assert.deepEqual(DESIGN_TOKENS.colors, [
    'primary',
    'secondary',
    'accent',
    'success',
    'success-dark',
    'warning',
    'danger',
    'muted',
    'foreground',
    'background',
  ]);
  assert.deepEqual(DESIGN_TOKENS.spacing, [
    '1',
    '1.5',
    '2',
    '2.5',
    '3',
    '3.5',
    '4',
    '5',
    '6',
    '8',
    '10',
    '12',
    '16',
    '20',
    '24',
  ]);
  assert.deepEqual(DESIGN_TOKENS.typography, [
    'xs',
    'sm',
    'base',
    'lg',
    'xl',
    '2xl',
    '3xl',
    '4xl',
  ]);
});

test('detects hardcoded palette, hex, and rgb colors', () => {
  withTempFile(
    '<div className="text-red-500 bg-blue-200/20" style={{ color: "#ff0000", background: "rgb(255, 0, 0)" }} />\n',
    (dir) => {
      const violations = collectViolations(dir, dir, { allowlist: {} });
      const details = violations.map((v) => v.detail).join('\n');
      assert.match(details, /hardcoded color "text-red-500"/);
      assert.match(details, /hardcoded color "bg-blue-200"/);
      assert.match(details, /hardcoded hex color "#ff0000"/);
      assert.match(details, /hardcoded color "rgb\(255, 0, 0\)"/);
    },
  );
});

test('detects arbitrary spacing and typography values', () => {
  withTempFile(
    '<div className="gap-[11px] p-[7px] mt-[0.5rem] text-[13px] leading-[1.7] tracking-[0.02em] text-5xl" />\n',
    (dir) => {
      const violations = collectViolations(dir, dir, { allowlist: {} });
      const rules = violations.map((v) => v.rule);
      assert.ok(rules.includes('arbitrary-spacing'));
      assert.ok(rules.includes('arbitrary-typography'));
      assert.ok(rules.some((r) => r === 'arbitrary-typography'));
      const details = violations.map((v) => v.detail).join('\n');
      assert.match(details, /gap-\[11px\]/);
      assert.match(details, /p-\[7px\]/);
      assert.match(details, /text-\[13px\]/);
      assert.match(details, /text-5xl/);
    },
  );
});

test('detects arbitrary radius, shadow, and transitions', () => {
  withTempFile(
    '<div className="rounded-[7px] shadow-[0_2px_4px_rgba(0,0,0,0.1)] transition-all duration-[250ms]" />\n',
    (dir) => {
      const violations = collectViolations(dir, dir, { allowlist: {} });
      const rules = new Set(violations.map((v) => v.rule));
      assert.ok(rules.has('arbitrary-radius'));
      assert.ok(rules.has('arbitrary-shadow'));
      assert.ok(rules.has('arbitrary-transition'));
    },
  );
});

test('detects raw Button and Card usage outside components/ui', () => {
  withTempFile(
    '<div className="rounded-card border border-border bg-surface"><button type="button">Go</button></div>\n',
    (dir) => {
      const violations = collectViolations(dir, dir, { allowlist: {} });
      const rules = new Set(violations.map((v) => v.rule));
      assert.ok(rules.has('raw-button'));
      assert.ok(rules.has('raw-card'));
    },
  );
});

test('does not flag raw buttons inside components/ui', () => {
  const dir = mkdtempSync(join(tmpdir(), 'design-system-lint-'));
  try {
    const nested = join(dir, 'components', 'ui', 'nested');
    mkdirSync(nested, { recursive: true });
    writeFileSync(
      join(nested, 'Control.tsx'),
      '<div className="rounded-card border border-border"><button type="button">ok</button></div>\n',
    );
    const violations = collectViolations(dir, dir, { allowlist: {} });
    assert.equal(
      violations.some((v) => v.rule === 'raw-button' || v.rule === 'raw-card'),
      false,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('passes when using design tokens and shared primitives', () => {
  withTempFile(
    '<div className="text-danger bg-warning/10 gap-4 p-6 rounded-lg shadow-md max-w-48 transition-colors">\n  <Button>Save</Button>\n</div>\n',
    (dir) => {
      const violations = collectViolations(dir, dir, { allowlist: {} });
      assert.deepEqual(violations, []);
    },
  );
});

test('respects line-based allowlist', () => {
  withTempFile('<div className="text-red-500" />\n', (dir) => {
    const violations = collectViolations(dir, dir, {
      allowlist: { 'hardcoded-color': ['component.tsx:1'] },
    });
    assert.deepEqual(violations, []);
  });
});

test('generates one story draft per violating component', () => {
  withTempFile(
    '<div className="text-red-500 gap-[11px]" />\n<button type="button">x</button>\n',
    (dir) => {
      const violations = collectViolations(dir, dir, { allowlist: {} });
      const stories = buildStories(violations);
      assert.equal(stories.length, 1);
      assert.equal(stories[0].priority, 'P3');
      assert.match(stories[0].title, /Fix design system violations in component\.tsx/);
      assert.match(stories[0].description, /Component\/file/);
      assert.equal(stories[0].violations.length, violations.length);
    },
  );
});

test('selfcheck fixture trips every rule', () => {
  const result = runCli(['--selfcheck']);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  for (const rule of ruleNames) {
    assert.match(result.stdout, new RegExp(`${rule}: OK`));
  }
});

test('CLI exits 1 on violations, supports --json and --stories', () => {
  withTempFile('<div className="text-red-500" />\n', (dir) => {
    const plain = runCli([dir]);
    assert.equal(plain.status, 1);
    assert.match(plain.stdout, /Design system lint: 1 violation\(s\)/);

    const json = runCli([dir, '--json']);
    assert.equal(json.status, 1);
    const parsed = JSON.parse(json.stdout);
    assert.equal(parsed.length, 1);
    assert.equal(parsed[0].rule, 'hardcoded-color');

    const stories = runCli([dir, '--stories']);
    assert.equal(stories.status, 0);
    const storyJson = JSON.parse(stories.stdout);
    assert.equal(storyJson.length, 1);
    assert.match(storyJson[0].title, /Fix design system violations/);
  });
});

test('CLI exits 0 on a clean component', () => {
  withTempFile('<div className="text-foreground gap-2 p-4 rounded-lg shadow-sm" />\n', (dir) => {
    const result = runCli([dir]);
    assert.equal(result.status, 0);
    assert.match(result.stdout, /0 violation\(s\)/);
  });
});
