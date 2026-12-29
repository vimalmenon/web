#!/usr/bin/env node
/**
 * Enforce 70% coverage threshold on changed files (COM-213).
 *
 * Collects changed source files against origin/main with `--diff-filter=ACMR`
 * (deleted files excluded), filters to testable source files (.ts, .tsx, .js, .jsx),
 * runs vitest with --coverage focused on those files, and asserts that coverage
 * on each changed file is at least 70%, failing the gate otherwise.
 */
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const DIFF_ARGS = [
  "diff",
  "--name-only",
  "--diff-filter=ACMR",
  "origin/main...HEAD",
];

export const SOURCE_EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx"]);
export const TEST_PATTERNS = [".test.", ".spec.", "__tests__"];

/** Keep only source files (not tests) with a source extension. */
export function filterChangedSourceFiles(changedFiles) {
  const seen = new Set();
  const result = [];
  for (const entry of changedFiles) {
    const file = String(entry).trim();
    if (!file) continue;
    if (!SOURCE_EXTENSIONS.has(path.extname(file).toLowerCase())) continue;
    if (TEST_PATTERNS.some((pattern) => file.includes(pattern))) continue;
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

/** Run vitest with --coverage focused on the given source files and return coverage data. */
export function runCoverageForFiles(sourceFiles, { cwd = process.cwd() } = {}) {
  if (sourceFiles.length === 0) {
    return {
      exitCode: 0,
      coverageData: null,
      message: "No changed source files to check",
    };
  }

  // Find related test files for the changed source files
  const testFiles = [];
  for (const file of sourceFiles) {
    // Convert source file path to potential test file paths
    const dir = path.dirname(file);
    const base = path.basename(file, path.extname(file));
    const extensions = [".test.tsx", ".test.ts", ".spec.tsx", ".spec.ts"];

    for (const ext of extensions) {
      const testFile = path.join(dir, base + ext);
      if (fs.existsSync(path.join(cwd, testFile))) {
        testFiles.push(testFile);
        break;
      }
    }
  }

  // Build vitest command with coverage focused on changed files
  // Convert paths to be relative to apps/admin directory
  const adminRelativeSourceFiles = sourceFiles.map((file) => {
    if (file.startsWith("apps/admin/")) {
      return file.substring("apps/admin/".length);
    }
    return file;
  });
  const includeArgs = adminRelativeSourceFiles.map(
    (file) => `--coverage.include=src/${file.replace(/^src\//, "")}`,
  );
  const args = [
    "vitest",
    "run",
    "--coverage",
    "--coverage.reporter=json-summary",
    "--coverage.thresholds.statements=0",
    "--coverage.thresholds.branches=0",
    "--coverage.thresholds.functions=0",
    "--coverage.thresholds.lines=0",
    ...includeArgs,
  ];

  // Add test files to run if we found any (paths relative to apps/admin)
  if (testFiles.length > 0) {
    // Convert paths from repo root to apps/admin relative paths
    const adminRelativeTestFiles = testFiles.map((file) => {
      // Remove apps/admin/ prefix if present
      if (file.startsWith("apps/admin/")) {
        return file.substring("apps/admin/".length);
      }
      return file;
    });
    args.push(...adminRelativeTestFiles);
  }

  // Run vitest from apps/admin directory where vitest.config.ts is located
  const adminDir = path.join(cwd, "apps/admin");
  const result = spawnSync("npx", args, {
    cwd: adminDir,
    encoding: "utf8",
    stdio: "inherit",
  });

  if (result.status !== 0) {
    return {
      exitCode: 1,
      coverageData: null,
      message: `vitest run failed with exit code ${result.status}`,
    };
  }

  // Read coverage summary
  const coveragePath = path.join(adminDir, "coverage/coverage-summary.json");
  try {
    const coverageData = JSON.parse(fs.readFileSync(coveragePath, "utf8"));
    return { exitCode: 0, coverageData, message: null };
  } catch (error) {
    return {
      exitCode: 1,
      coverageData: null,
      message: `Failed to read coverage summary: ${error.message}`,
    };
  }
}

/** Check if coverage meets the 70% threshold for all changed files. */
export function checkCoverageThreshold(
  coverageData,
  sourceFiles,
  threshold = 70,
  cwd = process.cwd(),
) {
  const failures = [];
  const adminDir = path.join(cwd, "apps/admin");

  for (const file of sourceFiles) {
    // Convert file path to match coverage data format
    // Coverage data uses absolute paths like /path/to/repo/apps/admin/src/components/ui/Badge.tsx
    let relativePath = file;
    if (file.startsWith("apps/admin/")) {
      relativePath = file.substring("apps/admin/".length);
    }
    const absolutePath = path.join(adminDir, relativePath);
    const fileCoverage = coverageData[absolutePath];

    if (!fileCoverage) {
      failures.push({ file, reason: "No coverage data found" });
      continue;
    }

    const metrics = ["statements", "branches", "functions", "lines"];
    for (const metric of metrics) {
      const pct = fileCoverage[metric]?.pct ?? 0;
      if (pct < threshold) {
        failures.push({
          file,
          metric,
          actual: pct,
          threshold,
        });
      }
    }
  }

  return failures;
}

/** Main entry point: collect, filter, run coverage, check threshold. */
export function runCoverageGate({
  cwd = process.cwd(),
  execFileSyncImpl = execFileSync,
  stderr = process.stderr,
  stdout = process.stdout,
} = {}) {
  try {
    const changedFiles = listChangedFiles({ cwd, execFileSyncImpl });
    const sourceFiles = filterChangedSourceFiles(changedFiles);

    if (sourceFiles.length === 0) {
      stdout.write("coverage-changed: no changed source files to check\n");
      return { exitCode: 0, failures: [] };
    }

    stdout.write(
      `coverage-changed: checking ${sourceFiles.length} changed source file(s)\n`,
    );
    for (const file of sourceFiles) {
      stdout.write(`  ${file}\n`);
    }

    const { coverageData, exitCode, message } = runCoverageForFiles(
      sourceFiles,
      { cwd },
    );
    if (exitCode !== 0) {
      stderr.write(`coverage-changed: ${message}\n`);
      return { exitCode: 1, failures: [] };
    }

    const failures = checkCoverageThreshold(coverageData, sourceFiles, 70);

    if (failures.length === 0) {
      stdout.write(
        "coverage-changed: all changed files meet 70% coverage threshold\n",
      );
      return { exitCode: 0, failures: [] };
    }

    stderr.write("coverage-changed: coverage threshold failures:\n");
    for (const failure of failures) {
      if (failure.reason) {
        stderr.write(`  ${failure.file}: ${failure.reason}\n`);
      } else {
        stderr.write(
          `  ${failure.file}: ${failure.metric} coverage ${failure.actual}% < ${failure.threshold}%\n`,
        );
      }
    }

    return { exitCode: 1, failures };
  } catch (error) {
    stderr.write(`coverage-changed: failed: ${error.message}\n`);
    return { exitCode: 1, failures: [] };
  }
}

function main() {
  return runCoverageGate().exitCode;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  process.exitCode = main();
}
