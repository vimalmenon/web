import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const adminDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = path.join(adminDir, 'src');
const skippedDirs = new Set(['node_modules', '.next', 'dist']);

// Fixed non-TSX inputs that are part of the compliance test surface
export const FIXED_INPUTS = [
  'src/index.css',
  'src/lib/focusRing.ts',
  'index.html',
  'dist/index.html',
  'public/service-worker.template.js',
];

function* collectTsxFiles(directory) {
  if (skippedDirs.has(path.basename(directory))) return;

  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      yield* collectTsxFiles(file);
    } else if (entry.isFile() && entry.name.endsWith('.tsx')) {
      yield file;
    }
  }
}

const tsxFiles = [];
if (fs.existsSync(srcDir)) {
  tsxFiles.push(...collectTsxFiles(srcDir));
}

// Convert to relative paths and normalize to POSIX separators
const relativeTsx = tsxFiles.map((file) => path.relative(adminDir, file).split(path.sep).join('/'));

// Combine and sort deterministically
const allInputs = [...relativeTsx, ...FIXED_INPUTS].sort();

// Output one per line
process.stdout.write(allInputs.join('\n') + '\n');
