#!/usr/bin/env node
/**
 * Evidence run orchestrator (COM-1059, COM-1060).
 *
 * Runs vitest on the compliance-tests directory, captures the output, and
 * appends it to the combined evidence file. Then invokes grep-evidence.mjs
 * to collect grep-based evidence and appends that to the same file under a
 * grep section header. Tracks both exit codes and exits non-zero when either
 * step fails without swallowing the first failure.
 */
import { spawnSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const EVIDENCE_FILE = fileURLToPath(
  new URL("../apps/admin/compliance-evidence.txt", import.meta.url),
);
const REPO_ROOT = fileURLToPath(new URL("..", import.meta.url));

const timestamp = new Date().toISOString();

// Step 1: Run vitest and capture output
console.log("## Step 1: Running vitest...\n");
const vitestResult = spawnSync(
  "npx",
  ["vitest", "run", "src/compliance-tests/"],
  {
    encoding: "utf8",
    cwd: `${REPO_ROOT}/apps/admin`,
    stdio: ["inherit", "pipe", "pipe"],
  },
);
const vitestExitCode = vitestResult.status ?? 1;
const vitestOutput = (vitestResult.stdout || "") + (vitestResult.stderr || "");

// Append vitest output to evidence file
const vitestEvidence = `\n\n## Vitest Evidence (${timestamp})\n\nExit code: ${vitestExitCode}\n\n${vitestOutput}\n`;
appendFileSync(EVIDENCE_FILE, vitestEvidence);
console.log(`\nVitest exit code: ${vitestExitCode}`);
console.log(`\nVitest evidence appended to ${EVIDENCE_FILE}`);

// Step 2: Invoke grep-evidence.mjs after vitest finishes (even if vitest failed)
console.log("\n## Step 2: Running grep-evidence...\n");
const grepResult = spawnSync("node", ["scripts/grep-evidence.mjs"], {
  encoding: "utf8",
  cwd: REPO_ROOT,
  stdio: ["inherit", "pipe", "pipe"],
});
const grepExitCode = grepResult.status ?? 1;
const grepOutput = (grepResult.stdout || "") + (grepResult.stderr || "");

// Print grep output to console
process.stdout.write(grepOutput);

// Append grep output to the same evidence file under a grep section header
const grepEvidence = `\n\n## Grep Evidence (${timestamp})\n\nExit code: ${grepExitCode}\n\n${grepOutput}\n`;
appendFileSync(EVIDENCE_FILE, grepEvidence);
console.log(`\nGrep evidence exit code: ${grepExitCode}`);
console.log(`\nGrep evidence appended to ${EVIDENCE_FILE}`);

const exitCode = vitestExitCode !== 0 ? vitestExitCode : grepExitCode;
process.exitCode = exitCode;
console.log(
  `\nEvidence run complete (vitest exit ${vitestExitCode}, grep exit ${grepExitCode}); exiting ${exitCode}.`,
);
