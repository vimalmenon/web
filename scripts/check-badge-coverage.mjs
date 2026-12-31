#!/usr/bin/env node
/**
 * check-badge-coverage.mjs
 *
 * Reads a vitest/v8 json-summary coverage report and exits with a distinct
 * status based on whether Badge.tsx line coverage meets the threshold.
 *
 * Exit codes:
 *   0 — Badge line coverage >= threshold
 *   2 — Badge line coverage < threshold
 *   1 — coverage file not found, unparseable, or Badge entry missing
 *
 * Usage:
 *   node scripts/check-badge-coverage.mjs [path-to-coverage-summary.json]
 *
 * Default path: apps/admin/coverage/coverage-summary.json (repo root).
 */

import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

/** Named constant — the single source of truth for the Badge line coverage gate. */
export const BADGE_LINE_COVERAGE_THRESHOLD = 70;

/**
 * Parse a coverage-summary.json object and return the line coverage pct for Badge.tsx.
 * @param {object} summary — the parsed json-summary object
 * @returns {number|null} — line coverage percentage, or null if Badge entry not found
 */
export function extractBadgeLineCoverage(summary) {
  if (!summary || typeof summary !== "object") return null;

  for (const [filePath, data] of Object.entries(summary)) {
    if (filePath.endsWith("Badge.tsx") && data?.lines?.pct != null) {
      return Number(data.lines.pct);
    }
  }
  return null;
}

/**
 * Determine whether the given line coverage meets the threshold.
 * @param {number} pct — line coverage percentage
 * @returns {boolean}
 */
export function meetsThreshold(pct) {
  return pct >= BADGE_LINE_COVERAGE_THRESHOLD;
}

function main() {
  const defaultPath = resolve(
    __dirname,
    "..",
    "apps",
    "admin",
    "coverage",
    "coverage-summary.json",
  );
  const coveragePath = process.argv[2] ? resolve(process.argv[2]) : defaultPath;

  let raw;
  try {
    raw = readFileSync(coveragePath, "utf8");
  } catch (err) {
    console.error(
      `check-badge-coverage: could not read coverage summary at ${coveragePath}`,
    );
    console.error(`  ${err.message}`);
    process.exit(1);
  }

  let summary;
  try {
    summary = JSON.parse(raw);
  } catch {
    console.error(
      `check-badge-coverage: failed to parse JSON from ${coveragePath}`,
    );
    process.exit(1);
  }

  const pct = extractBadgeLineCoverage(summary);
  if (pct == null) {
    console.error(
      `check-badge-coverage: Badge.tsx entry not found in ${coveragePath}`,
    );
    process.exit(1);
  }

  console.log(
    `Badge line coverage: ${pct}% (threshold: ${BADGE_LINE_COVERAGE_THRESHOLD}%)`,
  );

  if (meetsThreshold(pct)) {
    console.log("PASS — Badge coverage meets threshold.");
    process.exit(0);
  } else {
    console.log("FAIL — Badge coverage is below threshold.");
    process.exit(2);
  }
}

// Allow importing for tests without running main
if (
  process.argv[1] &&
  (process.argv[1].endsWith("check-badge-coverage.mjs") ||
    process.argv[1].endsWith("check-badge-coverage"))
) {
  main();
}
