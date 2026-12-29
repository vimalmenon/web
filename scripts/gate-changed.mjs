#!/usr/bin/env node
/**
 * Combined changed-file gate (COM-214).
 *
 * Collects changed files against origin/main (ACMR, same as lint-changed),
 * then runs oxlint, prettier --check, and focused vitest coverage in sequence.
 * Stops immediately on the first failing step (or spawn error) and exits
 * non-zero; exits 0 only when every gate passes.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { filterLintableFiles, listChangedFiles } from "./lint-changed.mjs";

export const ADMIN_SRC_PREFIX = "apps/admin/src/";
export const ADMIN_EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx"]);
export const TEST_FILE_RE = /\.(test|spec)\.(ts|tsx|js|jsx)$/;

/** Vitest fallback used when changed files have no admin source/test targets. */
export const FALLBACK_VITEST_TARGETS = [
  "apps/admin/src/components/ui/index.test.tsx",
];
export const FALLBACK_COVERAGE_INCLUDES = [
  "apps/admin/src/components/ui/index.tsx",
];

export function isAdminFile(file) {
  return (
    file.startsWith(ADMIN_SRC_PREFIX) &&
    ADMIN_EXTENSIONS.has(path.extname(file).toLowerCase())
  );
}

export function isTestFile(file) {
  return TEST_FILE_RE.test(file);
}

function toAppRelative(file) {
  return file.slice("apps/admin/".length);
}

function sourceForTestFile(testFile, { cwd, fileExists }) {
  const match = testFile.match(TEST_FILE_RE);
  if (!match) return null;
  const suffixLength = match[0].length;
  const base = testFile.slice(0, -suffixLength);
  for (const ext of [".tsx", ".ts", ".jsx", ".js"]) {
    const candidate = `${base}${ext}`;
    if (fileExists(path.join(cwd, candidate))) return candidate;
  }
  return null;
}

/** Plan focused vitest coverage targets for the changed admin files. */
export function planVitestTargets(
  changedFiles,
  { cwd = process.cwd(), fileExists = existsSync } = {},
) {
  const adminFiles = changedFiles.filter(isAdminFile);
  const testFiles = adminFiles.filter(isTestFile);
  const sourceFiles = adminFiles.filter(
    (file) => !isTestFile(file) && !file.endsWith(".d.ts"),
  );

  let targets = testFiles.slice();
  if (targets.length === 0) {
    for (const source of sourceFiles) {
      const ext = path.extname(source);
      const base = source.slice(0, -ext.length);
      for (const suffix of [".test.tsx", ".test.ts", ".spec.tsx", ".spec.ts"]) {
        const candidate = `${base}${suffix}`;
        if (fileExists(path.join(cwd, candidate))) {
          targets.push(candidate);
          break;
        }
      }
    }
  }

  let coverageIncludes = sourceFiles.slice();
  if (coverageIncludes.length === 0 && testFiles.length > 0) {
    for (const testFile of testFiles) {
      const source = sourceForTestFile(testFile, { cwd, fileExists });
      coverageIncludes.push(source ?? testFile);
    }
  }
  if (coverageIncludes.length === 0)
    coverageIncludes = FALLBACK_COVERAGE_INCLUDES;
  if (adminFiles.length === 0) targets = FALLBACK_VITEST_TARGETS;

  const args = ["vitest", "run", "--coverage"];
  for (const file of coverageIncludes) {
    args.push(`--coverage.include=${toAppRelative(file)}`);
  }
  for (const file of targets) args.push(toAppRelative(file));

  return {
    label: "vitest coverage",
    command: "npx",
    args,
    cwd: path.join(cwd, "apps/admin"),
    usedFallback: adminFiles.length === 0,
  };
}

/** Build the ordered gate steps for the changed lintable files. */
export function buildGateSteps(
  lintableFiles,
  { cwd = process.cwd(), fileExists = existsSync } = {},
) {
  return [
    {
      label: "oxlint",
      command: "npx",
      args: ["oxlint", ...lintableFiles],
      cwd,
    },
    {
      label: "prettier --check",
      command: "npx",
      args: ["prettier", "--check", ...lintableFiles],
      cwd,
    },
    planVitestTargets(lintableFiles, { cwd, fileExists }),
  ];
}

/** Collect changed files, run the three gates in order, and stop on first failure. */
export function runGateChanged({
  cwd = process.cwd(),
  execFileSyncImpl = execFileSync,
  fileExists = existsSync,
  spawnSyncImpl = spawnSync,
  stderr = process.stderr,
  stdout = process.stdout,
} = {}) {
  let lintableFiles = [];
  try {
    const changedFiles = listChangedFiles({ cwd, execFileSyncImpl });
    lintableFiles = filterLintableFiles(changedFiles);

    if (lintableFiles.length === 0) {
      stdout.write("gate-changed: no lintable changed files\n");
      return { lintableFiles, exitCode: 0 };
    }

    stdout.write(
      `gate-changed: ${lintableFiles.length} lintable changed file(s)\n`,
    );
    for (const file of lintableFiles) stdout.write(`  ${file}\n`);

    const steps = buildGateSteps(lintableFiles, { cwd, fileExists });
    if (steps[2].usedFallback) {
      stdout.write(
        "gate-changed: no admin changed files; using vitest smoke coverage fallback\n",
      );
    }

    for (const step of steps) {
      stdout.write(`gate-changed: running ${step.label}\n`);
      const result = spawnSyncImpl(step.command, step.args, {
        cwd: step.cwd,
        stdio: "inherit",
      });
      if (result.error) {
        stderr.write(
          `gate-changed: failed to run ${step.label}: ${result.error.message}\n`,
        );
        return { lintableFiles, exitCode: 1 };
      }
      if (result.status !== 0) {
        stderr.write(
          `gate-changed: ${step.label} failed (exit ${result.status ?? "unknown"})\n`,
        );
        return { lintableFiles, exitCode: 1 };
      }
    }
    return { lintableFiles, exitCode: 0 };
  } catch (error) {
    stderr.write(
      `gate-changed: failed to collect changed files: ${error.message}\n`,
    );
    return { lintableFiles, exitCode: 1 };
  }
}

function main() {
  return runGateChanged().exitCode;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  process.exitCode = main();
}
