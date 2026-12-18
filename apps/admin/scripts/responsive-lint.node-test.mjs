import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const scriptPath = fileURLToPath(new URL('./responsive-lint.mjs', import.meta.url));
const adminDir = path.resolve(path.dirname(scriptPath), '..');

function fixtureDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'responsive-lint-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function run(args = [], cwd = adminDir) {
  const result = spawnSync(process.execPath, [scriptPath, ...args], { cwd, encoding: 'utf8' });
  assert.ifError(result.error);
  return result;
}

test('reports fixed pixel widths and bare grid-cols with file, line, matched class and exits non-zero', (t) => {
  const dir = fixtureDir(t);
  fs.mkdirSync(path.join(dir, 'pages'));
  fs.writeFileSync(
    path.join(dir, 'pages', 'Grid.tsx'),
    'export const Grid = () => <div className="grid grid-cols-3 gap-2 grid-cols-3" />;\n'
  );
  fs.writeFileSync(
    path.join(dir, 'pages', 'Ignored.tsx'),
    [
      'export const Ignored = () => (',
      '  <div className="sm:w-[320px] sm:max-w-[200px] sm:grid-cols-3 grid-cols-1',
      '    w-[calc(50%-0.125rem)] max-w-[10rem] min-w-0 w-px',
      '    not-w-[320px] grid-cols-20 grid-cols-3/2 w-[320px]-suffix" />',
      ');',
    ].join('\n')
  );
  fs.writeFileSync(
    path.join(dir, 'Component.tsx'),
    [
      'export function Component() {',
      '  return <div className="w-[320px] min-w-[100px] max-w-[1700px]" />;',
      '}',
    ].join('\n')
  );

  const relativeDir = path.relative(adminDir, dir).split(path.sep).join('/');
  const focusedRelativeDir = path
    .relative(adminDir, fs.realpathSync(dir))
    .split(path.sep)
    .join('/');
  const component = `${relativeDir}/Component.tsx:2`;
  const grid = `${relativeDir}/pages/Grid.tsx:1  grid-cols-3  bare grid-cols without responsive prefix`;
  const result = run([dir]);

  assert.equal(result.status, 1);
  assert.equal(result.stderr, '');
  assert.equal(
    result.stdout,
    [
      `${component}  w-[320px]  fixed pixel width`,
      `${component}  min-w-[100px]  fixed pixel width`,
      `${component}  max-w-[1700px]  fixed pixel width`,
      grid,
      'Responsive lint (admin): 4 violation(s)',
      '',
    ].join('\n')
  );

  const focused = run([path.join('pages', 'Grid.tsx')], dir);
  assert.equal(focused.status, 1);
  assert.equal(
    focused.stdout,
    `${focusedRelativeDir}/pages/Grid.tsx:1  grid-cols-3  bare grid-cols without responsive prefix\nResponsive lint (admin): 1 violation(s)\n`
  );
});

test('exits zero and prints 0 violations for a clean fixture', (t) => {
  const dir = fixtureDir(t);
  fs.writeFileSync(
    path.join(dir, 'Clean.tsx'),
    'export const Clean = () => <div className="w-full max-w-full sm:grid-cols-2 lg:w-[320px] min-w-0 truncate" />;\n'
  );

  for (const name of ['node_modules', '.next', 'dist']) {
    fs.mkdirSync(path.join(dir, name));
    fs.writeFileSync(path.join(dir, name, 'Ignored.tsx'), 'const classes = "grid-cols-3";\n');
  }
  for (const name of ['Ignored.test.ts', 'Ignored.spec.tsx', 'Ignored.js']) {
    fs.writeFileSync(path.join(dir, name), 'const classes = "w-[320px] grid-cols-3";\n');
  }

  const result = run([dir]);

  assert.equal(result.status, 0);
  assert.equal(result.stderr, '');
  assert.equal(result.stdout, 'Responsive lint (admin): 0 violation(s)\n');
});

test('default target scans apps/admin/src regardless of cwd', (t) => {
  const explicit = run([path.join(adminDir, 'src')]);
  assert.match(explicit.stdout, /Responsive lint \(admin\): \d+ violation\(s\)\n$/);

  for (const cwd of [adminDir, fixtureDir(t)]) {
    const result = run([], cwd);
    assert.equal(result.stderr, '');
    assert.equal(result.status, explicit.status);
    assert.equal(result.stdout, explicit.stdout);
  }
});

test('reports a missing target on stderr and exits non-zero', (t) => {
  const target = path.join(fixtureDir(t), 'missing');
  const result = run([target]);

  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, `Responsive lint (admin): target not found: ${target}\n`);
});

test('npm run lint:responsive runs the responsive-lint script with the same exit code', () => {
  const packageJson = JSON.parse(fs.readFileSync(path.join(adminDir, 'package.json'), 'utf8'));
  assert.equal(packageJson.scripts['lint:responsive'], 'node scripts/responsive-lint.mjs');

  const direct = run([]);
  const viaNpm = spawnSync('npm', ['run', 'lint:responsive', '--silent'], {
    cwd: adminDir,
    encoding: 'utf8',
  });

  assert.ifError(viaNpm.error);
  assert.equal(viaNpm.status, 0);
  assert.equal(viaNpm.status, direct.status);
  assert.equal(viaNpm.stdout, direct.stdout);
  assert.match(viaNpm.stdout, /^Responsive lint \(admin\): \d+ violation\(s\)\n$/);
});

test('reports an unwrapped table and accepts a table inside overflow-x-auto', (t) => {
  const dir = fixtureDir(t);
  fs.writeFileSync(
    path.join(dir, 'Unwrapped.tsx'),
    'export const Unwrapped = () => <div><table><tbody /></table></div>;\n'
  );
  fs.writeFileSync(
    path.join(dir, 'Wrapped.tsx'),
    [
      'export const Wrapped = () => (',
      '  <div className="overflow-x-auto">',
      '    <table><tbody /></table>',
      '  </div>',
      ');',
    ].join('\n')
  );

  const relativeDir = path.relative(adminDir, dir).split(path.sep).join('/');
  const result = run([dir]);

  assert.equal(result.status, 1);
  assert.equal(
    result.stdout,
    `${relativeDir}/Unwrapped.tsx:1  <table>  table not wrapped in overflow-x-auto\nResponsive lint (admin): 1 violation(s)\n`
  );
});

test('reports whitespace-pre-wrap without break-words and accepts paired classes', (t) => {
  const dir = fixtureDir(t);
  fs.writeFileSync(
    path.join(dir, 'Unpaired.tsx'),
    'export const Unpaired = () => <p className="whitespace-pre-wrap text-sm">long</p>;\n'
  );
  fs.writeFileSync(
    path.join(dir, 'Paired.tsx'),
    'export const Paired = () => <p className="whitespace-pre-wrap break-words text-sm">long</p>;\n'
  );

  const relativeDir = path.relative(adminDir, dir).split(path.sep).join('/');
  const result = run([dir]);

  assert.equal(result.status, 1);
  assert.equal(
    result.stdout,
    `${relativeDir}/Unpaired.tsx:1  whitespace-pre-wrap  missing break-words\nResponsive lint (admin): 1 violation(s)\n`
  );
});
