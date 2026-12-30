// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { describe, expect, it } from 'vitest';
// @ts-expect-error Node typings not available in admin app.
import { execSync } from 'node:child_process';
// @ts-expect-error Node typings not available in admin app.
import { readFileSync, mkdtempSync, rmSync, copyFileSync, mkdirSync } from 'node:fs';
// @ts-expect-error Node typings not available in admin app.
import { join } from 'node:path';
// @ts-expect-error Node typings not available in admin app.
import { tmpdir } from 'node:os';

const ADMIN_ROOT = new URL('../../', import.meta.url);
const SCRIPT_PATH = join(ADMIN_ROOT.pathname, 'scripts', 'write-baseline-artifact.mjs');
const BASELINE_FILE = join(ADMIN_ROOT.pathname, 'baseline', 'artifact.json');

/**
 * Parse `git status --porcelain` output and return a Set of file paths that
 * are tracked modifications (exclude untracked '??' lines).
 */
function parseModifiedFiles(porcelain: string): Set<string> {
  const modified = new Set<string>();
  for (const line of porcelain.split('\n')) {
    if (!line.trim()) continue;
    // Porcelain format: XY filename (2-char status + space + path)
    // Untracked files start with '??' — skip those
    if (line.startsWith('??')) continue;
    // Extract the file path (after the 2-char status and space)
    const filePath = line.slice(3).trim();
    if (filePath) {
      modified.add(filePath);
    }
  }
  return modified;
}

describe('baseline artifact read-only guard (COM-2275)', () => {
  it('baseline capture does not modify tracked source files', () => {
    // Capture git status BEFORE running the generator
    const beforePorcelain = execSync('git status --porcelain', {
      cwd: ADMIN_ROOT.pathname,
      encoding: 'utf-8',
    });
    const beforeModified = parseModifiedFiles(beforePorcelain);

    // Filter to only source files under apps/admin/src/
    const beforeSourceFiles = new Set(
      Array.from(beforeModified).filter((f) => f.startsWith('apps/admin/src/'))
    );

    // Create a temp directory and copy the baseline there (for restoration)
    const tempDir = mkdtempSync(join(tmpdir(), 'baseline-readonly-'));
    const tempBaselineDir = join(tempDir, 'baseline');
    mkdirSync(tempBaselineDir, { recursive: true });
    const tempBaselineFile = join(tempBaselineDir, 'artifact.json');
    copyFileSync(BASELINE_FILE, tempBaselineFile);

    try {
      // Run the baseline generator
      execSync(`node "${SCRIPT_PATH}"`, {
        cwd: ADMIN_ROOT.pathname,
        stdio: 'pipe',
      });

      // Capture git status AFTER running the generator
      const afterPorcelain = execSync('git status --porcelain', {
        cwd: ADMIN_ROOT.pathname,
        encoding: 'utf-8',
      });
      const afterModified = parseModifiedFiles(afterPorcelain);

      // Filter to source files
      const afterSourceFiles = new Set(
        Array.from(afterModified).filter((f) => f.startsWith('apps/admin/src/'))
      );

      // Compare: no NEW source files should be modified
      const newModifications = Array.from(afterSourceFiles).filter(
        (f) => !beforeSourceFiles.has(f)
      );

      expect(
        newModifications,
        `Baseline generator modified tracked source files: ${newModifications.join(', ')}`
      ).toEqual([]);
    } finally {
      // Restore the baseline artifact (undo the generator's overwrite)
      copyFileSync(tempBaselineFile, BASELINE_FILE);
      // Clean up temp directory
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('baseline capture only modifies baseline/artifact.json', () => {
    // Capture git status BEFORE
    const beforePorcelain = execSync('git status --porcelain', {
      cwd: ADMIN_ROOT.pathname,
      encoding: 'utf-8',
    });
    const beforeModified = parseModifiedFiles(beforePorcelain);

    // Create a temp directory and copy the baseline there
    const tempDir = mkdtempSync(join(tmpdir(), 'baseline-readonly-'));
    const tempBaselineDir = join(tempDir, 'baseline');
    mkdirSync(tempBaselineDir, { recursive: true });
    const tempBaselineFile = join(tempBaselineDir, 'artifact.json');
    copyFileSync(BASELINE_FILE, tempBaselineFile);

    try {
      // Run the baseline generator
      execSync(`node "${SCRIPT_PATH}"`, {
        cwd: ADMIN_ROOT.pathname,
        stdio: 'pipe',
      });

      // Capture git status AFTER
      const afterPorcelain = execSync('git status --porcelain', {
        cwd: ADMIN_ROOT.pathname,
        encoding: 'utf-8',
      });
      const afterModified = parseModifiedFiles(afterPorcelain);

      // Find files that are newly modified (not in the before set)
      const newModifications = Array.from(afterModified).filter(
        (f) => !beforeModified.has(f)
      );

      // The ONLY file that should be newly modified is baseline/artifact.json
      const allowedModification = 'apps/admin/baseline/artifact.json';
      const unexpectedModifications = newModifications.filter(
        (f) => f !== allowedModification
      );

      expect(
        unexpectedModifications,
        `Baseline generator modified unexpected files: ${unexpectedModifications.join(', ')}`
      ).toEqual([]);
    } finally {
      // Restore the baseline artifact
      copyFileSync(tempBaselineFile, BASELINE_FILE);
      // Clean up temp directory
      rmSync(tempDir, { recursive: true, force: true });
    }
  });
});
