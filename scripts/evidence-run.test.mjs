// @vitest-environment node

import { spawnSync } from "node:child_process";
import {
  chmodSync,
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
    "grep",
    [
      `printf 'grep:%s\\n' "$*" >> "${logFile}"`,
      "cat <<'EOF'",
      "z.test.ts:node:fs",
      "a.test.ts:node:fs",
      "EOF",
      `exit ${grepExit}`,
    ].join("\n"),
  );

  return { root, binDir, logFile };
}

function runEvidenceScript({ binDir, root }) {
  return spawnSync(process.execPath, [SCRIPT], {
    cwd: root,
    env: { ...process.env, PATH: `${binDir}:${process.env.PATH}` },
    encoding: "utf8",
  });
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
    expect(lines[0]).toMatch(/^npx:/);
    expect(lines[1]).toMatch(/^grep:/);
    expect(log.indexOf("npx:")).toBeLessThan(log.indexOf("grep:"));
  });

  it("writes a vitest section followed by a grep section in the combined evidence file", () => {
    const workspace = createWorkspace();
    const result = runEvidenceScript(workspace);

    expect(result.status).toBe(0);
    const evidence = readEvidence(workspace.root);
    const vitestIndex = evidence.indexOf("=== VITEST EVIDENCE ===");
    const grepIndex = evidence.indexOf("=== GREP EVIDENCE ===");

    expect(vitestIndex).toBe(0);
    expect(grepIndex).toBeGreaterThan(vitestIndex);
    expect(evidence.slice(vitestIndex, grepIndex)).toContain("VITEST_OK");
    const grepSection = evidence.slice(grepIndex);
    expect(grepSection).toContain("Grep exit code: 0");
    expect(grepSection.indexOf("a.test.ts:node:fs")).toBeLessThan(
      grepSection.indexOf("z.test.ts:node:fs"),
    );
  });

  it("exits non-zero when the vitest step fails", () => {
    const workspace = createWorkspace({ npxExit: 3 });
    const result = runEvidenceScript(workspace);

    expect(result.status).toBe(3);
    expect(readEvidence(workspace.root)).toContain("Vitest exit code: 3");
  });

  it("exits non-zero when the grep step fails", () => {
    const workspace = createWorkspace({ grepExit: 2 });
    const result = runEvidenceScript(workspace);

    expect(result.status).toBe(2);
    expect(readEvidence(workspace.root)).toContain("Grep exit code: 2");
  });
});
