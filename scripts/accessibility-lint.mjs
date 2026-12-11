import fs from 'node:fs';
import path from 'node:path';

// Image elements must provide an alt attribute on the same line.
const IMAGE_MISSING_ALT_RE = /<img\b(?!.*\balt\s*=)/i;

// Clickable non-interactive elements must provide keyboard support.
const CLICKABLE_NON_INTERACTIVE_RE =
  /<(?:div|span|li|tr|td|article|section|p)\b(?=.*\b(?:onClick|onMouseDown)\b)(?!.*\b(?:role|tabIndex|onKeyDown|onKeyUp)\s*=)/i;

const targetDirectory = process.argv[2] ?? 'apps/admin/src';
const violations = [];

function collectFiles(directory) {
  const files = [];

  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (['node_modules', '.next', 'dist'].includes(entry.name)) continue;

    const filePath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      files.push(...collectFiles(filePath));
    } else if (entry.isFile() && /\.(?:ts|tsx)$/.test(entry.name)) {
      files.push(filePath);
    }
  }

  return files;
}

for (const filePath of collectFiles(targetDirectory)) {
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);

  lines.forEach((line, index) => {
    const location = `${filePath}:${index + 1}`;

    if (IMAGE_MISSING_ALT_RE.test(line)) {
      violations.push(`${location}  image missing alt attribute`);
    }

    if (CLICKABLE_NON_INTERACTIVE_RE.test(line)) {
      violations.push(
        `${location}  clickable non-interactive element without keyboard support`,
      );
    }
  });
}

for (const violation of violations) console.log(violation);
console.log(`Accessibility lint: ${violations.length} violation(s)`);
process.exit(violations.length > 0 ? 1 : 0);
