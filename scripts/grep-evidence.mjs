#!/usr/bin/env node

/**
 * Grep-based evidence collection for compliance tests (COM-1059).
 *
 * Runs deterministic grep commands against apps/admin/src/compliance-tests
 * and prints the captured output to stdout. Caller (scripts/evidence-run.mjs)
 * appends this output to the combined evidence file under a grep header.
 */

import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ADMIN_DIR = fileURLToPath(new URL("../apps/admin/", import.meta.url));

const commands = [
  "grep -r 'node:fs' src/compliance-tests | LC_ALL=C sort",
  "find src/compliance-tests -type f | LC_ALL=C sort",
];

let output = "";
for (const command of commands) {
  output += `$ ${command}\n`;
  try {
    output += execSync(command, {
      cwd: ADMIN_DIR,
      encoding: "utf8",
      stdio: ["pipe", "pipe", "pipe"],
    });
  } catch (error) {
    output += error.stdout || "";
    output += error.stderr || "";
  }
  output += "\n";
}

process.stdout.write(output);
