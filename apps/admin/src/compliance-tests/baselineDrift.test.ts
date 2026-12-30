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

describe('baseline artifact drift detection (COM-2332)', () => {
  it('committed baseline matches current source tree enumeration', () => {
    // Read the committed baseline BEFORE running the generator
    const committedContent = readFileSync(BASELINE_FILE, 'utf-8');
    const committedArtifact = JSON.parse(committedContent);

    // Create a temp directory and copy the baseline there
    const tempDir = mkdtempSync(join(tmpdir(), 'baseline-drift-'));
    const tempBaselineDir = join(tempDir, 'baseline');
    mkdirSync(tempBaselineDir, { recursive: true });
    const tempBaselineFile = join(tempBaselineDir, 'artifact.json');
    copyFileSync(BASELINE_FILE, tempBaselineFile);

    try {
      // Run the generator — it will overwrite baseline/artifact.json
      execSync(`node "${SCRIPT_PATH}"`, {
        cwd: ADMIN_ROOT.pathname,
        stdio: 'pipe',
      });

      // Read the freshly-generated artifact
      const generatedContent = readFileSync(BASELINE_FILE, 'utf-8');
      const generatedArtifact = JSON.parse(generatedContent);

      // Compare: if a new .tsx was added without regenerating, these will differ
      expect(generatedArtifact).toEqual(committedArtifact);
    } finally {
      // Restore the committed baseline (undo the generator's overwrite)
      copyFileSync(tempBaselineFile, BASELINE_FILE);
      // Clean up temp directory
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('baseline has expected schema and structure', () => {
    const baselineContent = readFileSync(BASELINE_FILE, 'utf-8');
    const baseline = JSON.parse(baselineContent);

    // The baseline must have the expected schema
    expect(baseline.schemaVersion).toBe(1);
    expect(Array.isArray(baseline.sourceFiles)).toBe(true);
    expect(baseline.sourceFiles.length).toBeGreaterThan(0);

    // Verify sourceFiles are sorted (deterministic ordering)
    const sorted = [...baseline.sourceFiles].sort();
    expect(baseline.sourceFiles).toEqual(sorted);

    // Verify no absolute paths in sourceFiles
    for (const path of baseline.sourceFiles) {
      expect(path).not.toMatch(/^\\/);
      expect(path).not.toMatch(/^[A-Z]:\\/);
    }
  });
});
