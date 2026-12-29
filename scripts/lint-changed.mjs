#!/usr/bin/env node
/**
 * Lint changed files (COM-152 / COM-156).
 *
 * Collects changed files against origin/main with `--diff-filter=ACMR`
 * (deleted files excluded), filters to lintable extensions, and exits 0
 * without invoking any lint/format tool when nothing matches. Otherwise runs
 * `npx oxlint` and `npx prettier --check` with the filtered paths as argv
 * arrays and returns a non-zero exit code when either tool fails.
 */
import { execFileSync, spawnSync } from "node:child_process";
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

export const OXLINT_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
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

/** Commands and argv arrays for the lint/format tools, run from repo root. */
export function buildToolInvocations(lintableFiles) {
  const oxlintFiles = lintableFiles.filter((file) =>
    OXLINT_EXTENSIONS.has(path.extname(file).toLowerCase()),
  );
  const invocations = [];
  if (oxlintFiles.length > 0) {
    invocations.push({
      label: "oxlint",
      command: "npx",
      args: ["oxlint", ...oxlintFiles],
    });
  }
  invocations.push({
    label: "prettier --check",
    command: "npx",
    args: ["prettier", "--check", ...lintableFiles],
  });
  return invocations;
}

/** Collect, filter, invoke lint/format tools, and propagate any failure. */
export function runLintChanged({
  cwd = process.cwd(),
  execFileSyncImpl = execFileSync,
  spawnSyncImpl = spawnSync,
  stderr = process.stderr,
  stdout = process.stdout,
} = {}) {
  let lintableFiles = [];
  try {
    const changedFiles = listChangedFiles({ cwd, execFileSyncImpl });
    lintableFiles = filterLintableFiles(changedFiles);

    if (lintableFiles.length === 0) {
      stdout.write("lint-changed: no lintable changed files\n");
      return { lintableFiles, exitCode: 0 };
    }

    stdout.write(
      `lint-changed: ${lintableFiles.length} lintable changed file(s)\n`,
    );
    for (const file of lintableFiles) stdout.write(`  ${file}\n`);

    const invocations = buildToolInvocations(lintableFiles);
    let exitCode = 0;
    for (const invocation of invocations) {
      const result = spawnSyncImpl(invocation.command, invocation.args, {
        cwd,
        stdio: "inherit",
      });
      if (result.error) {
        stderr.write(
          `lint-changed: failed to run ${invocation.label}: ${result.error.message}\n`,
        );
        exitCode = 1;
        continue;
      }
      if (result.status !== 0) {
        stderr.write(
          `lint-changed: ${invocation.label} failed (exit ${result.status ?? "unknown"})\n`,
        );
        exitCode = 1;
      }
    }
    return { lintableFiles, exitCode };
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
