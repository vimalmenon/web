#!/usr/bin/env node
/**
 * Lint-changed skeleton (COM-152).
 *
 * Collects changed files against origin/main with `--diff-filter=ACMR`
 * (deleted files excluded), filters to lintable extensions, and exits 0
 * without invoking any lint/format tool when nothing matches.
 */
import { execFileSync } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const DIFF_ARGS = [
  "diff",
  "--name-only",
  "--diff-filter=ACMR",
  "origin/main...HEAD",
];

export const LINTABLE_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".json",
  ".css",
  ".md",
]);

/** Keep only files with a lintable extension, preserving order and de-duplicating. */
export function filterLintableFiles(changedFiles) {
  const seen = new Set();
  const result = [];
  for (const entry of changedFiles) {
    const file = String(entry).trim();
    if (!file) continue;
    if (!LINTABLE_EXTENSIONS.has(path.extname(file).toLowerCase())) continue;
    if (seen.has(file)) continue;
    seen.add(file);
    result.push(file);
  }
  return result;
}

export function listChangedFiles({
  cwd = process.cwd(),
  execFileSyncImpl = execFileSync,
} = {}) {
  const output = execFileSyncImpl("git", DIFF_ARGS, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  return String(output)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

/** Run the skeleton: collect, filter, report, exit 0 when empty. */
export function runLintChanged({
  cwd = process.cwd(),
  execFileSyncImpl = execFileSync,
  stderr = process.stderr,
  stdout = process.stdout,
} = {}) {
  try {
    const changedFiles = listChangedFiles({ cwd, execFileSyncImpl });
    const lintableFiles = filterLintableFiles(changedFiles);

    if (lintableFiles.length === 0) {
      stdout.write("lint-changed: no lintable changed files\n");
      return { lintableFiles, exitCode: 0 };
    }

    stdout.write(
      `lint-changed: ${lintableFiles.length} lintable changed file(s)\n`,
    );
    for (const file of lintableFiles) stdout.write(`  ${file}\n`);
    return { lintableFiles, exitCode: 0 };
  } catch (error) {
    stderr.write(
      `lint-changed: failed to collect changed files: ${error.message}\n`,
    );
    return { lintableFiles: [], exitCode: 1 };
  }
}

function main() {
  return runLintChanged().exitCode;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  process.exitCode = main();
}
