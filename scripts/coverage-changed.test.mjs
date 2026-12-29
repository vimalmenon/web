import assert from "node:assert/strict";
import { test } from "node:test";
import {
  checkCoverageThreshold,
  DIFF_ARGS,
  filterChangedSourceFiles,
  listChangedFiles,
  runCoverageGate,
  SOURCE_EXTENSIONS,
} from "./coverage-changed.mjs";

test("diff args request changed files with ACMR filter against origin/main", () => {
  assert.deepEqual(DIFF_ARGS, [
    "diff",
    "--name-only",
    "--diff-filter=ACMR",
    "origin/main...HEAD",
  ]);
});

test("source extensions include ts, tsx, js, jsx", () => {
  assert.deepEqual([...SOURCE_EXTENSIONS].sort(), [
    ".js",
    ".jsx",
    ".ts",
    ".tsx",
  ]);
});

test("filters to source files, excluding test files and non-source extensions", () => {
  assert.deepEqual(
    filterChangedSourceFiles([
      "apps/admin/src/components/ui/Badge.tsx",
      "apps/admin/src/components/ui/Badge.test.tsx",
      "apps/admin/src/lib/utils.ts",
      "apps/admin/src/lib/utils.spec.ts",
      "apps/admin/src/__tests__/helpers.ts",
      "apps/admin/src/pages/Agents.tsx",
      "apps/admin/src/pages/Agents.test.tsx",
      "apps/admin/src/styles/app.css",
      "apps/admin/src/data/file.json",
      "",
      "apps/admin/src/components/ui/Badge.tsx",
    ]),
    [
      "apps/admin/src/components/ui/Badge.tsx",
      "apps/admin/src/lib/utils.ts",
      "apps/admin/src/pages/Agents.tsx",
    ],
  );
});

test("checkCoverageThreshold identifies files below 70%", () => {
  const cwd = "/repo";
  const coverageData = {
    "/repo/apps/admin/src/components/ui/Badge.tsx": {
      statements: { pct: 80 },
      branches: { pct: 65 },
      functions: { pct: 90 },
      lines: { pct: 75 },
    },
    "/repo/apps/admin/src/lib/utils.ts": {
      statements: { pct: 50 },
      branches: { pct: 40 },
      functions: { pct: 60 },
      lines: { pct: 55 },
    },
  };

  const failures = checkCoverageThreshold(
    coverageData,
    ["apps/admin/src/components/ui/Badge.tsx", "apps/admin/src/lib/utils.ts"],
    70,
    cwd,
  );

  assert.equal(failures.length, 5);
  assert.deepEqual(failures[0], {
    file: "apps/admin/src/components/ui/Badge.tsx",
    metric: "branches",
    actual: 65,
    threshold: 70,
  });
  assert.deepEqual(failures[1], {
    file: "apps/admin/src/lib/utils.ts",
    metric: "statements",
    actual: 50,
    threshold: 70,
  });
});

test("checkCoverageThreshold passes when all metrics meet threshold", () => {
  const cwd = "/repo";
  const coverageData = {
    "/repo/apps/admin/src/components/ui/Badge.tsx": {
      statements: { pct: 80 },
      branches: { pct: 75 },
      functions: { pct: 90 },
      lines: { pct: 85 },
    },
  };

  const failures = checkCoverageThreshold(
    coverageData,
    ["apps/admin/src/components/ui/Badge.tsx"],
    70,
    cwd,
  );

  assert.equal(failures.length, 0);
});

test("checkCoverageThreshold reports missing coverage data", () => {
  const cwd = "/repo";
  const coverageData = {};

  const failures = checkCoverageThreshold(
    coverageData,
    ["apps/admin/src/components/ui/Badge.tsx"],
    70,
    cwd,
  );

  assert.equal(failures.length, 1);
  assert.deepEqual(failures[0], {
    file: "apps/admin/src/components/ui/Badge.tsx",
    reason: "No coverage data found",
  });
});

test("runCoverageGate exits 0 when no changed source files", () => {
  const stdout = { write: () => {} };
  const stderr = { write: () => {} };

  const result = runCoverageGate({
    execFileSyncImpl: () => "",
    stdout,
    stderr,
  });

  assert.equal(result.exitCode, 0);
  assert.deepEqual(result.failures, []);
});

test("listChangedFiles parses git diff output", () => {
  const mockOutput =
    "apps/admin/src/components/ui/Badge.tsx\napps/admin/src/lib/utils.ts\n";
  const files = listChangedFiles({
    execFileSyncImpl: () => mockOutput,
  });

  assert.deepEqual(files, [
    "apps/admin/src/components/ui/Badge.tsx",
    "apps/admin/src/lib/utils.ts",
  ]);
});

test("listChangedFiles handles empty output", () => {
  const files = listChangedFiles({
    execFileSyncImpl: () => "",
  });

  assert.deepEqual(files, []);
});

test("listChangedFiles trims whitespace and filters empty lines", () => {
  const mockOutput =
    "\n  apps/admin/src/components/ui/Badge.tsx  \n\napps/admin/src/lib/utils.ts\n";
  const files = listChangedFiles({
    execFileSyncImpl: () => mockOutput,
  });

  assert.deepEqual(files, [
    "apps/admin/src/components/ui/Badge.tsx",
    "apps/admin/src/lib/utils.ts",
  ]);
});
