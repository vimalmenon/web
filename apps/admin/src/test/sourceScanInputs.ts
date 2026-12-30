/**
 * Source-scan input enumerator (COM-2339).
 *
 * Pure, side-effect-free helper that enumerates the `.tsx` source files under
 * `web/apps/admin/src` that the compliance test scanners inspect. Returns
 * POSIX-style paths relative to the admin app root (`web/apps/admin`),
 * deduplicated and sorted with a stable code-unit comparator so output is
 * byte-identical across runs.
 */
// @vitest-environment node

import { readdirSync } from 'node:fs';
import { dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ADMIN_ROOT = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const SRC_ROOT = `${ADMIN_ROOT}/src`;

/**
 * Recursively collect `.tsx` source files under a directory, excluding test
 * files, `node_modules`, and `dist`.
 */
function collectTsxFiles(directory: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory() && entry.name !== 'node_modules' && entry.name !== 'dist') {
      results.push(...collectTsxFiles(`${directory}/${entry.name}`));
    } else if (
      entry.isFile() &&
      entry.name.endsWith('.tsx') &&
      !/\.test\.tsx$/.test(entry.name) &&
      !/\.spec\.tsx$/.test(entry.name)
    ) {
      results.push(`${directory}/${entry.name}`);
    }
  }
  return results;
}

/**
 * Enumerate source-scan test inputs: every `.tsx` source file under
 * `web/apps/admin/src`, returned as POSIX paths relative to the admin app
 * root. Output is deduplicated and sorted with a stable code-unit comparator.
 */
export function enumerateSourceScanInputs(): string[] {
  const absolute = collectTsxFiles(SRC_ROOT);
  const relativePaths = absolute.map((abs) => relative(ADMIN_ROOT, abs).split(sep).join('/'));
  const deduped = Array.from(new Set(relativePaths));
  deduped.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  return deduped;
}
