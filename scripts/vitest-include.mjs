#!/usr/bin/env node
/**
 * Derive focused vitest include list from changed files (COM-212).
 *
 * Collects changed files against origin/main with `--diff-filter=ACMR`,
 * maps each changed source file to its corresponding test file, and outputs
 * the test file list for vitest include. Fails clearly when a changed source
 * file has no matching test.
 */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const DIFF_ARGS = [
  "diff",
  "--name-only",
  "--diff-filter=ACMR",
  "origin/main...HEAD",
];

const SOURCE_EXTENSIONS = new Set([".ts", ".tsx"]);
const SKIP_PATTERNS = [
  /\.test\.[jt]sx?$/,
  /\.spec\.[jt]sx?$/,
  /vitest\.config\.ts$/,
  /vite\.config\.ts$/,
  /tsconfig\.json$/,
  /package\.json$/,
  /package-lock\.json$/,
  /\.md$/,
  /\.css$/,
  /\.mjs$/,
  /\.cjs$/,
];

/** Keep only source files that should map to tests. */
export function filterSourceFiles(changedFiles) {
  const seen = new Set();
  const result = [];
  for (const entry of changedFiles) {
    const file = String(entry).trim();
    if (!file) continue;
    if (SKIP_PATTERNS.some((pattern) => pattern.test(file))) continue;
    const ext = path.extname(file).toLowerCase();
    if (!SOURCE_EXTENSIONS.has(ext)) continue;
    if (seen.has(file)) continue;
    seen.add(file);
    result.push(file);
  }
  return result;
}

/** Derive the test file path for a source file. */
export function deriveTestFile(sourceFile) {
  const dir = path.dirname(sourceFile);
  const base = path.basename(sourceFile, path.extname(sourceFile));
  return [
    path.join(dir, `${base}.test.tsx`),
    path.join(dir, `${base}.test.ts`),
  ];
}

/** Map source files to existing test files, returning missing sources. */
export function mapSourcesToTests(
  sourceFiles,
  { cwd = process.cwd(), existsSyncImpl = existsSync } = {},
) {
  const testFiles = [];
  const missing = [];
  const seen = new Set();

  for (const sourceFile of sourceFiles) {
    const candidates = deriveTestFile(sourceFile);
    const found = candidates.find((candidate) =>
      existsSyncImpl(path.join(cwd, candidate)),
    );
    if (found) {
      if (!seen.has(found)) {
        seen.add(found);
        testFiles.push(found);
      }
    } else {
      missing.push(sourceFile);
    }
  }

  return { testFiles, missing };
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

/** Run the script: collect, filter, map, report, exit non-zero on missing. */
export function runVitestInclude({
  cwd = process.cwd(),
  execFileSyncImpl = execFileSync,
  existsSyncImpl = existsSync,
  stderr = process.stderr,
  stdout = process.stdout,
} = {}) {
  try {
    const changedFiles = listChangedFiles({ cwd, execFileSyncImpl });
    const sourceFiles = filterSourceFiles(changedFiles);

    if (sourceFiles.length === 0) {
      stdout.write("vitest-include: no source files changed\n");
      return { testFiles: [], missing: [], exitCode: 0 };
    }

    const { testFiles, missing } = mapSourcesToTests(sourceFiles, {
      cwd,
      existsSyncImpl,
    });

    if (missing.length > 0) {
      stderr.write(
        `vitest-include: ${missing.length} source file(s) have no matching test:\n`,
      );
      for (const file of missing) stderr.write(`  ${file}\n`);
      stderr.write(
        `Add a test file (${missing[0].replace(
          /\.tsx?$/,
          ".test.tsx",
        )}) or update the mapping.\n`,
      );
      return { testFiles, missing, exitCode: 1 };
    }

    stdout.write(
      `vitest-include: ${testFiles.length} test file(s) for ${sourceFiles.length} changed source(s)\n`,
    );
    for (const file of testFiles) stdout.write(`  ${file}\n`);
    return { testFiles, missing, exitCode: 0 };
  } catch (error) {
    stderr.write(
      `vitest-include: failed to collect changed files: ${error.message}\n`,
    );
    return { testFiles: [], missing: [], exitCode: 1 };
  }
}

function main() {
  const result = runVitestInclude();
  if (result.exitCode === 0 && result.testFiles.length > 0) {
    process.stdout.write("\n# Use with vitest:\n");
    process.stdout.write(
      `# npx vitest run ${result.testFiles.map((f) => `'${f}'`).join(" ")}\n`,
    );
  }
  return result.exitCode;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  process.exitCode = main();
}
