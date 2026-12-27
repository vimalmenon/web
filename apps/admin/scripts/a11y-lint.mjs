import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const adminDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const target =
  process.argv[2] === undefined ? path.join(adminDir, 'src') : path.resolve(process.argv[2]);
const skippedDirs = new Set(['node_modules', '.next', 'dist', 'test', 'test-utils', 'mocks']);

// Accessibility rules
const rules = [
  // Images without alt text
  {
    pattern: /<img(?![^>]*\balt\s*=)[^>]*>/g,
    label: '<img> missing alt attribute',
  },
  // Buttons without accessible name
  {
    pattern: /<button(?![^>]*\baria-label\s*=)(?![^>]*>[\s\S]*?<)/g,
    label: '<button> may be missing accessible name',
  },
  // Interactive elements without focus styles
  {
    pattern: /onClick=\{[^}]+\}(?!.*focus-visible)/g,
    label: 'onClick handler without focus-visible styling',
  },
  // Links with no text content
  {
    pattern: /<a(?![^>]*\baria-label\s*=)[^>]*>\s*<\/a>/g,
    label: '<a> with no text or aria-label',
  },
  // Color contrast: hardcoded light colors on white
  {
    pattern: /text-gray-[234]00/g,
    label: 'low contrast text color (text-gray-200/300/400 on white)',
  },
  // Missing aria-label on icon-only buttons
  {
    pattern: /<Button[^>]*>\s*<\w+Icon/g,
    label: 'Button with only icon, may need aria-label',
  },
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
  console.error(`A11y lint (admin): target not found: ${target}`);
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
  const content = fs.readFileSync(path.resolve(adminDir, file), 'utf8');
  const lines = content.split(/\r?\n/);

  for (const [index, line] of lines.entries()) {
    // Skip comments
    if (line.trim().startsWith('//') || line.trim().startsWith('*')) continue;

    for (const { pattern, label } of rules) {
      pattern.lastIndex = 0;
      if (pattern.test(line)) {
        violations.add(`${file}:${index + 1}  ${label}`);
      }
    }
  }
}

const output = [...violations, `A11y lint (admin): ${violations.size} violation(s)`];
process.stdout.write(`${output.join('\n')}\n`, () => {
  process.exit(violations.size > 0 ? 1 : 0);
});
