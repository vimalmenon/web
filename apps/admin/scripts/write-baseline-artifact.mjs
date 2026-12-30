#!/usr/bin/env node
/**
 * Deterministic baseline artifact generator (COM-2334).
 *
 * Scans the admin app source tree and produces a deterministic JSON artifact
 * at web/apps/admin/baseline/artifact.json. The output is byte-identical across
 * runs: object keys are recursively sorted, arrays of records are sorted by a
 * stable key, paths use POSIX separators, and no timestamps/hostnames/absolute
 * paths appear in the output.
 *
 * Usage: node scripts/write-baseline-artifact.mjs
 */

import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ADMIN_ROOT = resolve(__dirname, '..');
const SRC_ROOT = join(ADMIN_ROOT, 'src');
const OUTPUT_DIR = join(ADMIN_ROOT, 'baseline');
const OUTPUT_FILE = join(OUTPUT_DIR, 'artifact.json');

/**
 * Recursively sort object keys alphabetically. Arrays of objects are sorted
 * by a stable key (id, name, or path) if present; otherwise left in original
 * order. Strings and primitives are returned as-is.
 */
function canonicalize(value) {
  if (Array.isArray(value)) {
    const canonicalized = value.map(canonicalize);
    // Sort arrays of objects by a stable key if present
    if (
      canonicalized.length > 0 &&
      typeof canonicalized[0] === 'object' &&
      canonicalized[0] !== null
    ) {
      const firstKey = Object.keys(canonicalized[0]).find((k) =>
        ['id', 'name', 'path'].includes(k)
      );
      if (firstKey) {
        canonicalized.sort((a, b) => {
          const av = a[firstKey];
          const bv = b[firstKey];
          if (typeof av === 'string' && typeof bv === 'string') {
            return av < bv ? -1 : av > bv ? 1 : 0;
          }
          return 0;
        });
      }
    }
    return canonicalized;
  }
  if (value !== null && typeof value === 'object') {
    const sorted = {};
    for (const key of Object.keys(value).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))) {
      sorted[key] = canonicalize(value[key]);
    }
    return sorted;
  }
  return value;
}

/**
 * Convert a path to POSIX separators.
 */
function toPosix(path) {
  return path.split(sep).join('/');
}

/**
 * Recursively collect .tsx source files under a directory, excluding test
 * files, node_modules, and dist.
 */
function collectSourceFiles(directory) {
  const results = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist') continue;
      results.push(...collectSourceFiles(join(directory, entry.name)));
    } else if (
      entry.isFile() &&
      entry.name.endsWith('.tsx') &&
      !entry.name.endsWith('.test.tsx') &&
      !entry.name.endsWith('.spec.tsx')
    ) {
      results.push(join(directory, entry.name));
    }
  }
  return results;
}

/**
 * Build the baseline artifact: a deterministic snapshot of the admin app's
 * source structure.
 */
function buildArtifact() {
  const sourceFiles = collectSourceFiles(SRC_ROOT);
  const relativePaths = sourceFiles.map((abs) => toPosix(relative(ADMIN_ROOT, abs)));
  const deduped = Array.from(new Set(relativePaths));
  deduped.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

  const artifact = {
    schemaVersion: 1,
    sourceFiles: deduped,
    metadata: {
      generator: 'write-baseline-artifact.mjs',
      root: toPosix(relative(ADMIN_ROOT, ADMIN_ROOT)),
    },
  };

  return canonicalize(artifact);
}

/**
 * Write the artifact to disk with fixed indentation and a trailing newline.
 */
function writeArtifact(artifact) {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  const json = JSON.stringify(artifact, null, 2) + '\n';
  writeFileSync(OUTPUT_FILE, json, 'utf-8');
  console.log(`Wrote baseline artifact to ${toPosix(relative(ADMIN_ROOT, OUTPUT_FILE))}`);
}

const artifact = buildArtifact();
writeArtifact(artifact);
