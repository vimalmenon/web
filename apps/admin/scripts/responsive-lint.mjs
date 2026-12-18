import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const adminDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const target =
  process.argv[2] === undefined ? path.join(adminDir, 'src') : path.resolve(process.argv[2]);
const skippedDirs = new Set(['node_modules', '.next', 'dist']);
const rules = [
  [/(?<=^|[\s"'`])(?:min-|max-)?w-\[\d+px\](?=$|[\s"'`])/g, 'fixed pixel width'],
  [/(?<=^|[\s"'`])grid-cols-[2-9](?=$|[\s"'`])/g, 'bare grid-cols without responsive prefix'],
];
const TABLE = /<table\b/i;
const WHITESPACE_PRE_WRAP_RE = /whitespace-pre-wrap/;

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
  console.error(`Responsive lint (admin): target not found: ${target}`);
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
  const divWrappers = [];
  for (const [index, line] of lines.entries()) {
    const matches = rules.flatMap(([pattern, label]) =>
      Array.from(line.matchAll(pattern), (match) => ({
        column: match.index,
        className: match[0],
        label,
      }))
    );

    // shortcut: scans tags line by line, use a JSX parser if multiline div tags need support.
    for (const { 0: tag, 1: closingDiv, index: column } of line.matchAll(
      /<(\/?)div\b[^>]*>|<table\b[^>]*>?/gi
    )) {
      if (TABLE.test(tag)) {
        if (!divWrappers.some(Boolean) && !/overflow-x-auto/.test(line)) {
          matches.push({
            column,
            className: '<table',
            label: 'table without overflow-x-auto wrapper',
          });
        }
      } else if (closingDiv) {
        divWrappers.pop();
      } else if (!/\/>\s*$/.test(tag)) {
        divWrappers.push(/overflow-x-auto/.test(tag));
      }
    }

    const preWrap = WHITESPACE_PRE_WRAP_RE.exec(line);
    if (preWrap && !/break-words|break-all/.test(line)) {
      matches.push({
        column: preWrap.index,
        className: preWrap[0],
        label: 'whitespace-pre-wrap without break-words or break-all',
      });
    }

    matches.sort((a, b) => a.column - b.column);
    for (const { className, label } of matches) {
      violations.add(`${file}:${index + 1}  ${className}  ${label}`);
    }
  }
}

const output = [...violations, `Responsive lint (admin): ${violations.size} violation(s)`];
process.stdout.write(`${output.join('\n')}\n`, () => {
  process.exit(violations.size > 0 ? 1 : 0);
});
