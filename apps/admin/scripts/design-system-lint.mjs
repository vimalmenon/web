import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const adminDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const target =
  process.argv[2] === undefined ? path.join(adminDir, 'src') : path.resolve(process.argv[2]);
const skippedDirs = new Set(['node_modules', '.next', 'dist', 'test', 'test-utils', 'mocks']);

// Hardcoded color values that should use design tokens instead
const hardcodedColorPatterns = [
  { pattern: /(?<=["'`\s])#[0-9a-fA-F]{3,8}(?=["'`\s])/g, label: 'hardcoded hex color' },
  { pattern: /(?<=["'`\s])rgb\(\s*\d+/g, label: 'hardcoded rgb color' },
  { pattern: /(?<=["'`\s])rgba\(\s*\d+/g, label: 'hardcoded rgba color' },
];

// Spacing inconsistencies
const spacingPatterns = [
  { pattern: /p-\[?\d+px\]?/g, label: 'fixed pixel padding' },
  { pattern: /m-\[?\d+px\]?/g, label: 'fixed pixel margin' },
];

function isSourceFile(file) {
  return /\.tsx?$/.test(file) && !/\.(?:test|spec)\.tsx?$/.test(file);
}

function* collectFiles(directory) {
  if (skippedDirs.has(path.basename(directory))) return;

  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      yield* collectFiles(file);
    } else if (entry.isFile() && isSourceFile(entry.name)) {
      yield file;
    }
  }
}

const stat = fs.statSync(target, { throwIfNoEntry: false });
if (!stat) {
  console.error(`Design system lint (admin): target not found: ${target}`);
  process.exit(1);
}

const files = [];
if (stat.isDirectory()) {
  files.push(...collectFiles(target));
} else if (stat.isFile() && isSourceFile(target)) {
  files.push(target);
}

const relativeFiles = files.map((file) => path.relative(adminDir, file).split(path.sep).join('/'));
const violations = new Set();

for (const file of relativeFiles.sort()) {
  const lines = fs.readFileSync(path.resolve(adminDir, file), 'utf8').split(/\r?\n/);
  for (const [index, line] of lines.entries()) {
    // Skip style blocks, CSS files, and comments
    if (line.trim().startsWith('//') || line.trim().startsWith('*')) continue;
    if (line.includes('style={{') || line.includes('style={')) continue;

    // Check for hardcoded colors in className strings
    const classNameMatches = line.match(/className=["'`]([^"'`]*)["'`]/g);
    if (classNameMatches) {
      for (const match of classNameMatches) {
        for (const { pattern, label } of hardcodedColorPatterns) {
          if (pattern.test(match)) {
            violations.add(`${file}:${index + 1}  ${label} in className`);
          }
        }
      }
    }

    // Check for fixed pixel spacing in className
    for (const { pattern, label } of spacingPatterns) {
      if (pattern.test(line)) {
        violations.add(`${file}:${index + 1}  ${label}`);
      }
    }
  }
}

const output = [...violations, `Design system lint (admin): ${violations.size} violation(s)`];
process.stdout.write(`${output.join('\n')}\n`, () => {
  process.exit(violations.size > 0 ? 1 : 0);
});
