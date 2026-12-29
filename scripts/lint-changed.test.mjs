import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  DIFF_ARGS,
  filterLintableFiles,
  LINTABLE_EXTENSIONS,
  runLintChanged,
} from "./lint-changed.mjs";

const SCRIPT = fileURLToPath(new URL("./lint-changed.mjs", import.meta.url));

function git(cwd, ...args) {
  return execFileSync("git", args, { cwd, encoding: "utf8" });
}

function initRepo() {
  const dir = mkdtempSync(path.join(tmpdir(), "lint-changed-"));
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

function makeFakeToolBin(dir) {
  const binDir = path.join(dir, "fake-bin");
  mkdirSync(binDir, { recursive: true });
  for (const tool of ["oxlint", "prettier"]) {
    const toolPath = path.join(binDir, tool);
    writeFileSync(
      toolPath,
      `#!/bin/sh\necho invoked >> "${path.join(dir, "tool-invoked.log")}"\nexit 1\n`,
    );
    chmodSync(toolPath, 0o755);
  }
  return binDir;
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

test("diff args request changed files with ACMR filter against origin/main", () => {
  assert.deepEqual(DIFF_ARGS, [
    "diff",
    "--name-only",
    "--diff-filter=ACMR",
    "origin/main...HEAD",
  ]);
});

test("filters to lintable extensions, preserving order and de-duplicating", () => {
  assert.deepEqual([...LINTABLE_EXTENSIONS].sort(), [
    ".cjs",
    ".css",
    ".js",
    ".json",
    ".jsx",
    ".md",
    ".mjs",
    ".ts",
    ".tsx",
  ]);
  assert.deepEqual(
    filterLintableFiles([
      "apps/admin/src/b.tsx",
      "README.md",
      "assets/logo.png",
      "scripts/lint-changed.mjs",
      "data/file.JSON",
      "",
      "apps/admin/src/b.tsx",
      "package.json",
      "styles/app.css",
      "photo.jpg",
      "src/a.ts",
      "src/b.js",
      "src/c.jsx",
      "src/d.cjs",
    ]),
    [
      "apps/admin/src/b.tsx",
      "README.md",
      "scripts/lint-changed.mjs",
      "data/file.JSON",
      "package.json",
      "styles/app.css",
      "src/a.ts",
      "src/b.js",
      "src/c.jsx",
      "src/d.cjs",
    ],
  );
});

test("exits 0 without invoking oxlint/prettier when no files changed", (t) => {
  const dir = initRepo();
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(path.join(dir, "keep.ts"), "export const a = 1;\n");
  commitAll(dir, "initial");
  pointOriginMainAtHead(dir);
  const binDir = makeFakeToolBin(dir);

  const result = runScript(dir, binDir);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /no lintable changed files/);
  assert.equal(
    spawnSync("test", ["-e", path.join(dir, "tool-invoked.log")]).status === 0,
    false,
  );
});

test("exits 0 without invoking tools when only non-lintable files changed", (t) => {
  const dir = initRepo();
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(path.join(dir, "keep.ts"), "export const a = 1;\n");
  commitAll(dir, "initial");
  pointOriginMainAtHead(dir);
  writeFileSync(path.join(dir, "notes.txt"), "note\n");
  writeFileSync(path.join(dir, "logo.png"), "binary\n");
  commitAll(dir, "non-lintable changes");
  const binDir = makeFakeToolBin(dir);

  const result = runScript(dir, binDir);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /no lintable changed files/);
  assert.equal(
    spawnSync("test", ["-e", path.join(dir, "tool-invoked.log")]).status === 0,
    false,
  );
});

test("lists lintable changed files and excludes deleted files via ACMR", (t) => {
  const dir = initRepo();
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(path.join(dir, "gone.ts"), "export const gone = 1;\n");
  writeFileSync(path.join(dir, "keep.md"), "# Keep\n");
  commitAll(dir, "initial");
  pointOriginMainAtHead(dir);

  rmSync(path.join(dir, "gone.ts"));
  writeFileSync(path.join(dir, "keep.md"), "# Keep\n\nUpdated.\n");
  writeFileSync(path.join(dir, "added.css"), ".x { color: red; }\n");
  writeFileSync(path.join(dir, "ignored.txt"), "ignore\n");
  commitAll(dir, "modify, add, delete");
  const binDir = makeFakeToolBin(dir);

  const result = runScript(dir, binDir);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /2 lintable changed file\(s\)/);
  assert.match(result.stdout, /keep\.md/);
  assert.match(result.stdout, /added\.css/);
  assert.doesNotMatch(result.stdout, /gone\.ts/);
  assert.doesNotMatch(result.stdout, /ignored\.txt/);
  assert.equal(
    spawnSync("test", ["-e", path.join(dir, "tool-invoked.log")]).status === 0,
    false,
  );
});

test("runLintChanged returns 0 with no output files for empty diff", () => {
  const stdout = { write: () => {} };
  const stderr = { write: () => {} };
  const result = runLintChanged({
    execFileSyncImpl: (_command, args) => {
      assert.deepEqual(args, DIFF_ARGS);
      return "";
    },
    stdout,
    stderr,
  });
  assert.deepEqual(result, { lintableFiles: [], exitCode: 0 });
});

test("deleted-only change produces no lintable files and exit 0", (t) => {
  const dir = initRepo();
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(path.join(dir, "removed.ts"), "export const removed = 1;\n");
  commitAll(dir, "initial");
  pointOriginMainAtHead(dir);
  rmSync(path.join(dir, "removed.ts"));
  commitAll(dir, "delete file");
  const binDir = makeFakeToolBin(dir);

  const result = runScript(dir, binDir);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /no lintable changed files/);
  assert.doesNotMatch(result.stdout, /removed\.ts/);
});
