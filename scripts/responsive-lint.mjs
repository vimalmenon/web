import fs from 'node:fs';
import path from 'node:path';

// Flags arbitrary fixed pixel widths (w-[Npx], min-w-[Npx]); excludes max-w-*, min-w-0, and breakpoint-prefixed widths.
const FIXED_WIDTH_RE = /(?:^|[^-])(?:w|min-w)-\[[0-9]/;

// Flags a multi-column grid count with no responsive prefix (grid-cols-3 but not sm:grid-cols-3).
const BARE_GRID_COLS_RE = /(?<![\w:])grid-cols-[2-9]/;

// Flags pre-wrapped whitespace without word-breaking support on the same line.
const WHITESPACE_PRE_WRAP_RE = /whitespace-pre-wrap/;

const targetDirectory = process.argv[2] ?? 'apps/admin/src';
const violations = [];

function collectFiles(directory) {
  const files = [];

  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.next' || entry.name === 'dist') {
      continue;
    }

    const filePath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      files.push(...collectFiles(filePath));
    } else if (entry.isFile() && /\.(?:tsx|ts)$/.test(entry.name)) {
      files.push(filePath);
    }
  }

  return files;
}

for (const filePath of collectFiles(targetDirectory)) {
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);

  lines.forEach((line, index) => {
    const location = `${filePath}:${index + 1}`;

    if (FIXED_WIDTH_RE.test(line)) {
      violations.push(`${location}  arbitrary fixed pixel width`);
    }

    if (BARE_GRID_COLS_RE.test(line)) {
      violations.push(`${location}  bare grid column count without responsive prefix`);
    }

    if (WHITESPACE_PRE_WRAP_RE.test(line) && !/break-words|break-all/.test(line)) {
      violations.push(`${location}  whitespace-pre-wrap without break-words or break-all`);
    }
  });
}

for (const violation of violations) {
  console.log(violation);
}

console.log(`Responsive lint: ${violations.length} violation(s)`);
process.exit(violations.length > 0 ? 1 : 0);
