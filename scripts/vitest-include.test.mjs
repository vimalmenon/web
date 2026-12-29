import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import {
  deriveTestFile,
  DIFF_ARGS,
  filterSourceFiles,
  mapSourcesToTests,
  runVitestInclude,
} from "./vitest-include.mjs";

function git(cwd, ...args) {
  return execFileSync("git", args, { cwd, encoding: "utf8" });
}

function initRepo() {
  const dir = mkdtempSync(path.join(tmpdir(), "vitest-include-"));
  git(dir, "init", "-q");
  git(dir, "config", "user.email", "test@example.com");
  git(dir, "config", "user.name", "Test User");
  return dir;
}

function commitAll(dir, message) {
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", message);
}

function pointOriginMainAtHead(dir) {
  git(dir, "update-ref", "refs/remotes/origin/main", "HEAD");
}

test("diff args request changed files with ACMR filter against origin/main", () => {
  assert.deepEqual(DIFF_ARGS, [
    "diff",
    "--name-only",
    "--diff-filter=ACMR",
    "origin/main...HEAD",
  ]);
});

test("filterSourceFiles keeps source files and skips tests, configs, and non-source extensions", () => {
  assert.deepEqual(
    filterSourceFiles([
      "apps/admin/src/pages/Foo.tsx",
      "apps/admin/src/pages/Foo.test.tsx",
      "apps/admin/src/components/ui/Badge.tsx",
      "apps/admin/src/components/ui/Badge.spec.tsx",
      "apps/admin/vitest.config.ts",
      "apps/admin/package.json",
      "README.md",
      "styles/app.css",
      "scripts/lint-changed.mjs",
      "apps/admin/src/lib/utils.ts",
      "",
      "apps/admin/src/pages/Foo.tsx",
    ]),
    [
      "apps/admin/src/pages/Foo.tsx",
      "apps/admin/src/components/ui/Badge.tsx",
      "apps/admin/src/lib/utils.ts",
    ],
  );
});

test("deriveTestFile returns .test.tsx and .test.ts candidates", () => {
  assert.deepEqual(deriveTestFile("apps/admin/src/pages/Foo.tsx"), [
    "apps/admin/src/pages/Foo.test.tsx",
    "apps/admin/src/pages/Foo.test.ts",
  ]);
  assert.deepEqual(deriveTestFile("apps/admin/src/lib/utils.ts"), [
    "apps/admin/src/lib/utils.test.tsx",
    "apps/admin/src/lib/utils.test.ts",
  ]);
});

test("mapSourcesToTests finds existing tests and reports missing ones", () => {
  const existsSyncImpl = (file) =>
    file === "apps/admin/src/pages/Foo.test.tsx" ||
    file === "apps/admin/src/lib/utils.test.ts";

  const { testFiles, missing } = mapSourcesToTests(
    [
      "apps/admin/src/pages/Foo.tsx",
      "apps/admin/src/lib/utils.ts",
      "apps/admin/src/components/ui/Badge.tsx",
    ],
    { cwd: "", existsSyncImpl },
  );

  assert.deepEqual(testFiles, [
    "apps/admin/src/pages/Foo.test.tsx",
    "apps/admin/src/lib/utils.test.ts",
  ]);
  assert.deepEqual(missing, ["apps/admin/src/components/ui/Badge.tsx"]);
});

test("mapSourcesToTests de-duplicates test files when multiple sources map to the same test", () => {
  const existsSyncImpl = (file) => file === "apps/admin/src/lib/utils.test.ts";

  const { testFiles } = mapSourcesToTests(
    ["apps/admin/src/lib/utils.ts", "apps/admin/src/lib/utils.ts"],
    { cwd: "", existsSyncImpl },
  );

  assert.deepEqual(testFiles, ["apps/admin/src/lib/utils.test.ts"]);
});

test("runVitestInclude exits 0 with no output when no source files changed", () => {
  const stdout = { write: () => {} };
  const stderr = { write: () => {} };
  const result = runVitestInclude({
    execFileSyncImpl: () => "",
    stdout,
    stderr,
  });
  assert.deepEqual(result, { testFiles: [], missing: [], exitCode: 0 });
});

test("runVitestInclude exits 0 and lists test files when all sources have tests", () => {
  const stdout = { write: () => {} };
  const stderr = { write: () => {} };
  const existsSyncImpl = (file) =>
    file.endsWith("apps/admin/src/pages/Foo.test.tsx");

  const result = runVitestInclude({
    execFileSyncImpl: () => "apps/admin/src/pages/Foo.tsx\n",
    existsSyncImpl,
    stdout,
    stderr,
  });

  assert.deepEqual(result.testFiles, ["apps/admin/src/pages/Foo.test.tsx"]);
  assert.deepEqual(result.missing, []);
  assert.equal(result.exitCode, 0);
});

test("runVitestInclude exits 1 and lists missing sources when a source has no test", () => {
  const stdout = { write: () => {} };
  const stderrMessages = [];
  const stderr = { write: (message) => stderrMessages.push(message) };
  const existsSyncImpl = () => false;

  const result = runVitestInclude({
    execFileSyncImpl: () => "apps/admin/src/components/ui/Badge.tsx\n",
    existsSyncImpl,
    stdout,
    stderr,
  });

  assert.deepEqual(result.testFiles, []);
  assert.deepEqual(result.missing, ["apps/admin/src/components/ui/Badge.tsx"]);
  assert.equal(result.exitCode, 1);
  assert.ok(
    stderrMessages.some((message) =>
      /1 source file\(s\) have no matching test/.test(message),
    ),
  );
  assert.ok(
    stderrMessages.some((message) =>
      /apps\/admin\/src\/components\/ui\/Badge\.tsx/.test(message),
    ),
  );
});

test("runVitestInclude exits 1 when git diff fails", () => {
  const stderrMessages = [];
  const result = runVitestInclude({
    execFileSyncImpl: () => {
      throw new Error("git not found");
    },
    stdout: { write: () => {} },
    stderr: { write: (message) => stderrMessages.push(message) },
  });

  assert.equal(result.exitCode, 1);
  assert.ok(
    stderrMessages.some((message) =>
      /failed to collect changed files/.test(message),
    ),
  );
});

test("runVitestInclude works end-to-end with a real git repo", (t) => {
  const dir = initRepo();
  t.after(() => rmSync(dir, { recursive: true, force: true }));

  mkdirSync(path.join(dir, "apps/admin/src/pages"), { recursive: true });
  writeFileSync(
    path.join(dir, "apps/admin/src/pages/Foo.tsx"),
    "export const Foo = () => null;\n",
  );
  writeFileSync(
    path.join(dir, "apps/admin/src/pages/Foo.test.tsx"),
    "import { describe, it } from 'vitest';\ndescribe('Foo', () => { it('works', () => {}); });\n",
  );
  commitAll(dir, "initial");
  pointOriginMainAtHead(dir);

  writeFileSync(
    path.join(dir, "apps/admin/src/pages/Bar.tsx"),
    "export const Bar = () => null;\n",
  );
  writeFileSync(
    path.join(dir, "apps/admin/src/pages/Bar.test.tsx"),
    "import { describe, it } from 'vitest';\ndescribe('Bar', () => { it('works', () => {}); });\n",
  );
  commitAll(dir, "add Bar");

  const stdoutMessages = [];
  const stderrMessages = [];
  const result = runVitestInclude({
    cwd: dir,
    stdout: { write: (message) => stdoutMessages.push(message) },
    stderr: { write: (message) => stderrMessages.push(message) },
  });

  assert.equal(result.exitCode, 0);
  assert.deepEqual(result.testFiles, ["apps/admin/src/pages/Bar.test.tsx"]);
  assert.deepEqual(result.missing, []);
  assert.ok(stdoutMessages.some((message) => /1 test file\(s\)/.test(message)));
});

test("runVitestInclude fails end-to-end when a source has no test", (t) => {
  const dir = initRepo();
  t.after(() => rmSync(dir, { recursive: true, force: true }));

  mkdirSync(path.join(dir, "apps/admin/src/components/ui"), {
    recursive: true,
  });
  writeFileSync(
    path.join(dir, "apps/admin/src/components/ui/Badge.tsx"),
    "export const Badge = () => null;\n",
  );
  commitAll(dir, "initial");
  pointOriginMainAtHead(dir);

  writeFileSync(
    path.join(dir, "apps/admin/src/components/ui/New.tsx"),
    "export const New = () => null;\n",
  );
  commitAll(dir, "add New without test");

  const stderrMessages = [];
  const result = runVitestInclude({
    cwd: dir,
    stdout: { write: () => {} },
    stderr: { write: (message) => stderrMessages.push(message) },
  });

  assert.equal(result.exitCode, 1);
  assert.deepEqual(result.missing, ["apps/admin/src/components/ui/New.tsx"]);
  assert.ok(
    stderrMessages.some((message) =>
      /1 source file\(s\) have no matching test/.test(message),
    ),
  );
});
