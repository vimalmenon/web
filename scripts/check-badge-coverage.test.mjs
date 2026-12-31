/**
 * Tests for check-badge-coverage.mjs
 *
 * Run: node --test scripts/check-badge-coverage.test.mjs
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import {
  extractBadgeLineCoverage,
  meetsThreshold,
  BADGE_LINE_COVERAGE_THRESHOLD,
} from "./check-badge-coverage.mjs";

const SCRIPT_PATH = new URL("./check-badge-coverage.mjs", import.meta.url)
  .pathname;

describe("extractBadgeLineCoverage", () => {
  it("returns line pct for a Badge.tsx entry", () => {
    const summary = {
      "/repo/src/components/ui/Badge.tsx": {
        lines: { total: 50, covered: 40, skipped: 0, pct: 80 },
      },
    };
    assert.equal(extractBadgeLineCoverage(summary), 80);
  });

  it("returns null when no Badge.tsx entry exists", () => {
    const summary = {
      "/repo/src/components/ui/Button.tsx": {
        lines: { total: 50, covered: 40, skipped: 0, pct: 80 },
      },
    };
    assert.equal(extractBadgeLineCoverage(summary), null);
  });

  it("returns null for null/undefined input", () => {
    assert.equal(extractBadgeLineCoverage(null), null);
    assert.equal(extractBadgeLineCoverage(undefined), null);
  });

  it("returns null when Badge entry has no lines data", () => {
    const summary = {
      "/repo/src/components/ui/Badge.tsx": {},
    };
    assert.equal(extractBadgeLineCoverage(summary), null);
  });
});

describe("meetsThreshold", () => {
  it("returns true at exactly the threshold", () => {
    assert.equal(meetsThreshold(BADGE_LINE_COVERAGE_THRESHOLD), true);
  });

  it("returns true above the threshold", () => {
    assert.equal(meetsThreshold(85), true);
  });

  it("returns false below the threshold", () => {
    assert.equal(meetsThreshold(69.9), false);
  });

  it("returns false for zero", () => {
    assert.equal(meetsThreshold(0), false);
  });
});

describe("BADGE_LINE_COVERAGE_THRESHOLD", () => {
  it("is 70", () => {
    assert.equal(BADGE_LINE_COVERAGE_THRESHOLD, 70);
  });
});

describe("CLI exit codes", () => {
  let tempDir;

  it("exits 0 when coverage >= threshold", () => {
    tempDir = mkdtempSync(join(tmpdir(), "badge-cov-"));
    const covPath = join(tempDir, "coverage-summary.json");
    writeFileSync(
      covPath,
      JSON.stringify({
        "/repo/src/components/ui/Badge.tsx": {
          lines: { total: 50, covered: 40, skipped: 0, pct: 80 },
        },
      }),
    );

    try {
      execFileSync("node", [SCRIPT_PATH, covPath], { stdio: "pipe" });
      // exit 0 = success
    } catch (err) {
      assert.fail(`Expected exit 0, got exit ${err.status}`);
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it("exits 2 when coverage < threshold", () => {
    tempDir = mkdtempSync(join(tmpdir(), "badge-cov-"));
    const covPath = join(tempDir, "coverage-summary.json");
    writeFileSync(
      covPath,
      JSON.stringify({
        "/repo/src/components/ui/Badge.tsx": {
          lines: { total: 50, covered: 30, skipped: 0, pct: 60 },
        },
      }),
    );

    let exitCode;
    try {
      execFileSync("node", [SCRIPT_PATH, covPath], { stdio: "pipe" });
      exitCode = 0;
    } catch (err) {
      exitCode = err.status;
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
    assert.equal(exitCode, 2, `Expected exit 2, got ${exitCode}`);
  });

  it("exits 1 when coverage file does not exist", () => {
    let exitCode;
    try {
      execFileSync(
        "node",
        [SCRIPT_PATH, "/nonexistent/path/coverage-summary.json"],
        {
          stdio: "pipe",
        },
      );
      exitCode = 0;
    } catch (err) {
      exitCode = err.status;
    }
    assert.equal(exitCode, 1, `Expected exit 1, got ${exitCode}`);
  });

  it("exits 1 when Badge entry is missing from summary", () => {
    tempDir = mkdtempSync(join(tmpdir(), "badge-cov-"));
    const covPath = join(tempDir, "coverage-summary.json");
    writeFileSync(
      covPath,
      JSON.stringify({
        "/repo/src/components/ui/Button.tsx": {
          lines: { total: 50, covered: 40, skipped: 0, pct: 80 },
        },
      }),
    );

    let exitCode;
    try {
      execFileSync("node", [SCRIPT_PATH, covPath], { stdio: "pipe" });
      exitCode = 0;
    } catch (err) {
      exitCode = err.status;
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
    assert.equal(exitCode, 1, `Expected exit 1, got ${exitCode}`);
  });

  it("exits 1 when file contains invalid JSON", () => {
    tempDir = mkdtempSync(join(tmpdir(), "badge-cov-"));
    const covPath = join(tempDir, "coverage-summary.json");
    writeFileSync(covPath, "not valid json{{{");

    let exitCode;
    try {
      execFileSync("node", [SCRIPT_PATH, covPath], { stdio: "pipe" });
      exitCode = 0;
    } catch (err) {
      exitCode = err.status;
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
    assert.equal(exitCode, 1, `Expected exit 1, got ${exitCode}`);
  });
});
