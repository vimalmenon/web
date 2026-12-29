#!/usr/bin/env node

/**
 * Evidence collection script for compliance tests.
 * Runs vitest first, then grep commands, capturing all output to a combined evidence file.
 */

import { execSync } from "node:child_process";
import { appendFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const EVIDENCE_FILE = join(process.cwd(), "apps/admin/compliance-evidence.txt");
const ADMIN_DIR = join(process.cwd(), "apps/admin");

// Clear the evidence file at the start
writeFileSync(EVIDENCE_FILE, "");

console.log("=== Evidence Collection Script ===\n");

// Step 1: Run vitest with verbose output
console.log("Step 1: Running vitest with verbose output...");
const vitestHeader = `=== VITEST EVIDENCE ===
Date: ${new Date().toISOString()}
Command: npx vitest run complianceBadge --reporter=verbose
Working directory: ${ADMIN_DIR}

`;

appendFileSync(EVIDENCE_FILE, vitestHeader);

let vitestExitCode = 0;
try {
  const vitestOutput = execSync(
    "npx vitest run complianceBadge --reporter=verbose",
    {
      cwd: ADMIN_DIR,
      encoding: "utf8",
      stdio: ["pipe", "pipe", "pipe"],
    },
  );
  appendFileSync(EVIDENCE_FILE, vitestOutput);
  console.log("✓ Vitest completed successfully");
} catch (error) {
  vitestExitCode = error.status || 1;
  appendFileSync(EVIDENCE_FILE, error.stdout || "");
  appendFileSync(EVIDENCE_FILE, error.stderr || "");
  console.error(`✗ Vitest failed with exit code ${vitestExitCode}`);
}

appendFileSync(EVIDENCE_FILE, `\nVitest exit code: ${vitestExitCode}\n\n`);

// Step 2: Run grep commands with deterministic sorting
console.log("\nStep 2: Running grep commands...");
const grepHeader = `=== GREP EVIDENCE ===
Date: ${new Date().toISOString()}
Command: grep -r 'node:fs' src/compliance-tests | LC_ALL=C sort
Working directory: ${ADMIN_DIR}

`;

appendFileSync(EVIDENCE_FILE, grepHeader);

let grepExitCode = 0;
try {
  const grepRawOutput = execSync("grep -r 'node:fs' src/compliance-tests", {
    cwd: ADMIN_DIR,
    encoding: "utf8",
    stdio: ["pipe", "pipe", "pipe"],
  });
  const grepOutput = execSync("LC_ALL=C sort", {
    cwd: ADMIN_DIR,
    input: grepRawOutput,
    encoding: "utf8",
    stdio: ["pipe", "pipe", "pipe"],
  });
  appendFileSync(EVIDENCE_FILE, grepOutput);
  console.log("✓ Grep completed successfully");
} catch (error) {
  grepExitCode = error.status || 1;
  appendFileSync(EVIDENCE_FILE, error.stdout || "");
  appendFileSync(EVIDENCE_FILE, error.stderr || "");
  console.error(`✗ Grep failed: ${error.message}`);
}

appendFileSync(EVIDENCE_FILE, `\nGrep exit code: ${grepExitCode}\n`);

console.log(`\n=== Evidence collection complete ===`);
console.log(`Evidence file: ${EVIDENCE_FILE}`);
console.log(`Vitest exit code: ${vitestExitCode}`);
console.log(`Grep exit code: ${grepExitCode}`);

// Exit non-zero if either step failed
const exitCode = vitestExitCode || grepExitCode;
if (exitCode !== 0) {
  process.exit(exitCode);
}
