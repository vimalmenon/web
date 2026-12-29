import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  buildGateSteps,
  FALLBACK_COVERAGE_INCLUDES,
  FALLBACK_VITEST_TARGETS,
  planVitestTargets,
  runGateChanged,
} from "./gate-changed.mjs";

const SCRIPT = fileURLToPath(new URL("./gate-changed.mjs", import.meta.url));
const PACKAGE_JSON = fileURLToPath(new URL("../package.json", import.meta.url));

function git(cwd, ...args) {
  return execFileSync("git", args, { cwd, encoding: "utf8" });
}

function initRepo() {
  const dir = mkdtempSync(path.join(tmpdir(), "gate-changed-"));
  git(dir, "init", "-q");
  git(dir, "config", "user.email", "test@example.com");
  git(dir, "config", "user.name", "Test User");
  mkdirSync(path.join(dir, "apps/admin/src"), { recursive: true });
  writeFileSync(
    path.join(dir, "apps/admin/src/keep.ts"),
    "export const keep = 1;\n",
  );
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", "initial");
  git(dir, "update-ref", "refs/remotes/origin/main", "HEAD");
  return dir;
}

function commitAll(dir, message) {
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", message);
}

function makeFakeToolBin(
  dir,
  { oxlintExit = 0, prettierExit = 0, vitestExit = 0 } = {},
) {
  const binDir = path.join(dir, "fake-bin");
  mkdirSync(binDir, { recursive: true });
  const logPath = path.join(dir, "tool-invoked.log");
  const toolPath = path.join(binDir, "npx");
  writeFileSync(
    toolPath,
    `#!/bin/sh
for arg in "$@"; do
  printf 'ARG:%s\\n' "$arg" >> "${logPath}"
done
printf 'END\\n' >> "${logPath}"
case "$1" in
  oxlint) exit ${oxlintExit} ;;
  prettier) exit ${prettierExit} ;;
  vitest) exit ${vitestExit} ;;
esac
exit 0
`,
  );
  chmodSync(toolPath, 0o755);
  return binDir;
}

function toolInvocations(dir) {
  const logPath = path.join(dir, "tool-invoked.log");
  if (!existsSync(logPath)) return [];
  return readFileSync(logPath, "utf8")
    .split("END\n")
    .filter((block) => block.trim().length > 0)
    .map((block) =>
      block
        .split("\n")
        .filter((line) => line.startsWith("ARG:"))
        .map((line) => line.slice(4)),
    );
}

function runScript(dir, binDir) {
  return spawnSync(process.execPath, [SCRIPT], {
    cwd: dir,
    encoding: "utf8",
    env: {
      ...process.env,
      PATH: `${binDir}:${process.env.PATH ?? ""}`,
    },
  });
}

test("package.json exposes the combined gate:changed npm script", () => {
  const pkg = JSON.parse(readFileSync(PACKAGE_JSON, "utf8"));
  assert.equal(pkg.scripts["gate:changed"], "node scripts/gate-changed.mjs");
});

test("buildGateSteps returns oxlint, prettier, and vitest in order", () => {
  const dir = "/repo";
  const steps = buildGateSteps(
    ["apps/admin/src/a.ts", "apps/admin/src/b.test.tsx"],
    { cwd: dir, fileExists: () => false },
  );

  assert.deepEqual(
    steps.map((step) => step.label),
    ["oxlint", "prettier --check", "vitest coverage"],
  );
  assert.deepEqual(steps[0].args, [
    "oxlint",
    "apps/admin/src/a.ts",
    "apps/admin/src/b.test.tsx",
  ]);
  assert.deepEqual(steps[1].args, [
    "prettier",
    "--check",
    "apps/admin/src/a.ts",
    "apps/admin/src/b.test.tsx",
  ]);
  assert.deepEqual(steps[2].args, [
    "vitest",
    "run",
    "--coverage",
    "--coverage.include=src/a.ts",
    "src/b.test.tsx",
  ]);
  assert.equal(steps[2].cwd, path.join(dir, "apps/admin"));
});

test("source-only changes discover sibling tests and include the changed source", () => {
  const dir = "/repo";
  const result = planVitestTargets(["apps/admin/src/foo.ts"], {
    cwd: dir,
    fileExists: (candidate) =>
      candidate === path.join(dir, "apps/admin/src/foo.test.tsx"),
  });

  assert.deepEqual(result.args, [
    "vitest",
    "run",
    "--coverage",
    "--coverage.include=src/foo.ts",
    "src/foo.test.tsx",
  ]);
});

test("test-only changes map coverage back to the sibling source file", () => {
  const dir = "/repo";
  const result = planVitestTargets(["apps/admin/src/foo.test.tsx"], {
    cwd: dir,
    fileExists: (candidate) =>
      candidate === path.join(dir, "apps/admin/src/foo.tsx"),
  });

  assert.deepEqual(result.args, [
    "vitest",
    "run",
    "--coverage",
    "--coverage.include=src/foo.tsx",
    "src/foo.test.tsx",
  ]);
});

test("non-admin changes use the focused vitest fallback step", () => {
  const dir = "/repo";
  const result = planVitestTargets(["scripts/gate-changed.mjs"], { cwd: dir });

  assert.equal(result.usedFallback, true);
  assert.deepEqual(result.args, [
    "vitest",
    "run",
    "--coverage",
    ...FALLBACK_COVERAGE_INCLUDES.map(
      (file) => `--coverage.include=${file.slice("apps/admin/".length)}`,
    ),
    ...FALLBACK_VITEST_TARGETS.map((file) => file.slice("apps/admin/".length)),
  ]);
});

test("exits 0 only after oxlint, prettier, and focused vitest all pass", (t) => {
  const dir = initRepo();
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(path.join(dir, "apps/admin/src/a.ts"), "export const a = 1;\n");
  writeFileSync(
    path.join(dir, "apps/admin/src/b.test.tsx"),
    "export const b = 2;\n",
  );
  commitAll(dir, "admin changes");
  const binDir = makeFakeToolBin(dir);

  const result = runScript(dir, binDir);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(toolInvocations(dir), [
    ["oxlint", "apps/admin/src/a.ts", "apps/admin/src/b.test.tsx"],
    ["prettier", "--check", "apps/admin/src/a.ts", "apps/admin/src/b.test.tsx"],
    [
      "vitest",
      "run",
      "--coverage",
      "--coverage.include=src/a.ts",
      "src/b.test.tsx",
    ],
  ]);
  assert.match(result.stdout, /gate-changed: running oxlint/);
  assert.match(result.stdout, /gate-changed: running prettier --check/);
  assert.match(result.stdout, /gate-changed: running vitest coverage/);
});

test("stops immediately on oxlint failure without running prettier or vitest", (t) => {
  const dir = initRepo();
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(path.join(dir, "apps/admin/src/a.ts"), "export const a = 1;\n");
  commitAll(dir, "admin change");
  const binDir = makeFakeToolBin(dir, { oxlintExit: 1, prettierExit: 0 });

  const result = runScript(dir, binDir);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /oxlint failed/);
  assert.deepEqual(toolInvocations(dir), [["oxlint", "apps/admin/src/a.ts"]]);
});

test("stops immediately on prettier failure without running vitest", (t) => {
  const dir = initRepo();
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(path.join(dir, "apps/admin/src/a.ts"), "export const a = 1;\n");
  commitAll(dir, "admin change");
  const binDir = makeFakeToolBin(dir, { oxlintExit: 0, prettierExit: 1 });

  const result = runScript(dir, binDir);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /prettier --check failed/);
  assert.deepEqual(toolInvocations(dir), [
    ["oxlint", "apps/admin/src/a.ts"],
    ["prettier", "--check", "apps/admin/src/a.ts"],
  ]);
});

test("propagates a vitest coverage failure after lint and format pass", (t) => {
  const dir = initRepo();
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(path.join(dir, "apps/admin/src/a.ts"), "export const a = 1;\n");
  commitAll(dir, "admin change");
  const binDir = makeFakeToolBin(dir, {
    oxlintExit: 0,
    prettierExit: 0,
    vitestExit: 1,
  });

  const result = runScript(dir, binDir);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /vitest coverage failed/);
  assert.deepEqual(
    toolInvocations(dir).map((args) => args[0]),
    ["oxlint", "prettier", "vitest"],
  );
});

test("non-admin lintable changes run all three gates with the vitest fallback", (t) => {
  const dir = initRepo();
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(path.join(dir, "scripts"), { recursive: true });
  writeFileSync(
    path.join(dir, "scripts/tool.mjs"),
    "export const tool = true;\n",
  );
  commitAll(dir, "scripts change");
  const binDir = makeFakeToolBin(dir);

  const result = runScript(dir, binDir);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /using vitest smoke coverage fallback/);
  assert.deepEqual(
    toolInvocations(dir).map((args) => args[0]),
    ["oxlint", "prettier", "vitest"],
  );
});

test("exits 0 without invoking tools when no lintable files changed", (t) => {
  const dir = initRepo();
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const binDir = makeFakeToolBin(dir);

  const result = runScript(dir, binDir);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /no lintable changed files/);
  assert.deepEqual(toolInvocations(dir), []);
});

test("spawn errors stop the gate and return non-zero", () => {
  let spawnCalls = 0;
  const result = runGateChanged({
    execFileSyncImpl: () => "apps/admin/src/a.ts\n",
    spawnSyncImpl: () => {
      spawnCalls += 1;
      return { error: new Error("npx missing") };
    },
    stdout: { write: () => {} },
    stderr: { write: () => {} },
  });

  assert.equal(result.exitCode, 1);
  assert.equal(spawnCalls, 1);
});

test("failed changed-file collection returns non-zero", () => {
  const result = runGateChanged({
    execFileSyncImpl: () => {
      throw new Error("git unavailable");
    },
    stdout: { write: () => {} },
    stderr: { write: () => {} },
  });

  assert.deepEqual(result, { lintableFiles: [], exitCode: 1 });
});
