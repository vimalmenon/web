// @vitest-environment node

import { spawnSync } from "node:child_process";
import {
  chmodSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const SCRIPT = fileURLToPath(new URL("./evidence-run.mjs", import.meta.url));
const tempDirs = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    rmSync(tempDirs.pop(), { recursive: true, force: true });
  }
});

function createWorkspace({ grepExit = 0, npxExit = 0 } = {}) {
  const root = mkdtempSync(path.join(tmpdir(), "evidence-run-"));
  tempDirs.push(root);
  mkdirSync(path.join(root, "apps/admin"), { recursive: true });
  mkdirSync(path.join(root, "scripts"), { recursive: true });
  copyFileSync(SCRIPT, path.join(root, "scripts/evidence-run.mjs"));

  const binDir = path.join(root, "bin");
  mkdirSync(binDir);
  const logFile = path.join(root, "invocations.log");

  const writeTool = (name, body) => {
    const toolPath = path.join(binDir, name);
    writeFileSync(toolPath, `#!/bin/sh\n${body}\n`);
    chmodSync(toolPath, 0o755);
  };

  writeTool(
    "npx",
    [
      `printf 'npx:%s\\n' "$*" >> "${logFile}"`,
      "cat <<'EOF'",
      "VITEST_OK",
      "EOF",
      `exit ${npxExit}`,
    ].join("\n"),
  );

  writeTool(
    "node",
    [
      `printf 'node:%s\\n' "$*" >> "${logFile}"`,
      "cat <<'EOF'",
      "GREP_OK",
      "EOF",
      `exit ${grepExit}`,
    ].join("\n"),
  );

  return { root, binDir, logFile };
}

function runEvidenceScript({ binDir, root }) {
  return spawnSync(
    process.execPath,
    [path.join(root, "scripts/evidence-run.mjs")],
    {
      cwd: root,
      env: { ...process.env, PATH: `${binDir}:${process.env.PATH}` },
      encoding: "utf8",
    },
  );
}

function readEvidence(root) {
  return readFileSync(
    path.join(root, "apps/admin/compliance-evidence.txt"),
    "utf8",
  );
}

describe("evidence-run.mjs", () => {
  it("runs vitest before the grep-evidence step", () => {
    const workspace = createWorkspace();
    const result = runEvidenceScript(workspace);

    expect(result.status).toBe(0);
    const log = readFileSync(workspace.logFile, "utf8");
    const lines = log.trim().split("\n");
    expect(lines[0]).toMatch(/^npx:.*vitest/);
    expect(lines[1]).toMatch(/^node:.*scripts\/grep-evidence\.mjs/);
    expect(log.indexOf("npx:")).toBeLessThan(log.indexOf("node:"));
  });

  it("writes a vitest section followed by a grep section in the combined evidence file", () => {
    const workspace = createWorkspace();
    const result = runEvidenceScript(workspace);

    expect(result.status).toBe(0);
    const evidence = readEvidence(workspace.root);
    const vitestIndex = evidence.indexOf("## Vitest Evidence");
    const grepIndex = evidence.indexOf("## Grep Evidence");

    expect(vitestIndex).toBeGreaterThan(-1);
    expect(grepIndex).toBeGreaterThan(vitestIndex);
    const vitestSection = evidence.slice(vitestIndex, grepIndex);
    expect(vitestSection).toContain("VITEST_OK");
    expect(vitestSection).toContain("Exit code: 0");
    expect(evidence.slice(grepIndex)).toContain("GREP_OK");
    expect(evidence.slice(grepIndex)).toContain("Exit code: 0");
  });

  it("exits non-zero when the vitest step fails", () => {
    const workspace = createWorkspace({ npxExit: 3 });
    const result = runEvidenceScript(workspace);

    expect(result.status).toBe(3);
    const evidence = readEvidence(workspace.root);
    expect(evidence).toContain("## Vitest Evidence");
    expect(evidence).toContain("Exit code: 3");
    expect(evidence).toContain("## Grep Evidence");
  });

  it("exits non-zero when the grep-evidence step fails", () => {
    const workspace = createWorkspace({ grepExit: 2 });
    const result = runEvidenceScript(workspace);

    expect(result.status).toBe(2);
    const evidence = readEvidence(workspace.root);
    expect(evidence).toContain("## Grep Evidence");
    expect(evidence).toContain("Exit code: 2");
  });
});
