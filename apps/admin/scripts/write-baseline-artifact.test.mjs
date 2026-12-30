// @vitest-environment node
// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { describe, expect, it } from 'vitest';
import { execSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ADMIN_ROOT = join(__dirname, '..');
const SCRIPT_PATH = join(ADMIN_ROOT, 'scripts', 'write-baseline-artifact.mjs');
const OUTPUT_DIR = join(ADMIN_ROOT, 'baseline');
const OUTPUT_FILE = join(OUTPUT_DIR, 'artifact.json');

describe('write-baseline-artifact.mjs (COM-2334)', () => {
  it('produces deterministic output across runs', () => {
    // Clean output directory
    rmSync(OUTPUT_DIR, { recursive: true, force: true });

    // First run
    execSync(`node ${SCRIPT_PATH}`, { cwd: ADMIN_ROOT, stdio: 'pipe' });
    const first = readFileSync(OUTPUT_FILE, 'utf-8');

    // Clean and second run
    rmSync(OUTPUT_DIR, { recursive: true, force: true });
    execSync(`node ${SCRIPT_PATH}`, { cwd: ADMIN_ROOT, stdio: 'pipe' });
    const second = readFileSync(OUTPUT_FILE, 'utf-8');

    expect(first).toBe(second);
  });

  it('writes output with trailing newline', () => {
    rmSync(OUTPUT_DIR, { recursive: true, force: true });
    execSync(`node ${SCRIPT_PATH}`, { cwd: ADMIN_ROOT, stdio: 'pipe' });
    const content = readFileSync(OUTPUT_FILE, 'utf-8');
    expect(content.endsWith('\n')).toBe(true);
  });

  it('uses POSIX separators in paths', () => {
    rmSync(OUTPUT_DIR, { recursive: true, force: true });
    execSync(`node ${SCRIPT_PATH}`, { cwd: ADMIN_ROOT, stdio: 'pipe' });
    const content = readFileSync(OUTPUT_FILE, 'utf-8');
    // Should not contain backslashes (Windows separators)
    expect(content.includes('\\')).toBe(false);
  });

  it('contains no absolute paths', () => {
    rmSync(OUTPUT_DIR, { recursive: true, force: true });
    execSync(`node ${SCRIPT_PATH}`, { cwd: ADMIN_ROOT, stdio: 'pipe' });
    const content = readFileSync(OUTPUT_FILE, 'utf-8');
    const artifact = JSON.parse(content);

    // Check sourceFiles array for absolute paths
    if (artifact.sourceFiles && Array.isArray(artifact.sourceFiles)) {
      for (const path of artifact.sourceFiles) {
        expect(path.startsWith('/')).toBe(false);
        expect(path.startsWith('C:')).toBe(false);
      }
    }
  });

  it('contains no timestamps or hostnames', () => {
    rmSync(OUTPUT_DIR, { recursive: true, force: true });
    execSync(`node ${SCRIPT_PATH}`, { cwd: ADMIN_ROOT, stdio: 'pipe' });
    const content = readFileSync(OUTPUT_FILE, 'utf-8');
    const artifact = JSON.parse(content);

    // Should not have timestamp fields
    expect(artifact.timestamp).toBeUndefined();
    expect(artifact.generatedAt).toBeUndefined();
    expect(artifact.createdAt).toBeUndefined();

    // Should not have hostname fields
    expect(artifact.hostname).toBeUndefined();
    expect(artifact.host).toBeUndefined();
  });

  it('has sorted object keys', () => {
    rmSync(OUTPUT_DIR, { recursive: true, force: true });
    execSync(`node ${SCRIPT_PATH}`, { cwd: ADMIN_ROOT, stdio: 'pipe' });
    const content = readFileSync(OUTPUT_FILE, 'utf-8');
    const artifact = JSON.parse(content);

    // Top-level keys should be sorted
    const topKeys = Object.keys(artifact);
    const sortedTopKeys = [...topKeys].sort();
    expect(topKeys).toEqual(sortedTopKeys);

    // Nested metadata keys should be sorted
    if (artifact.metadata) {
      const metaKeys = Object.keys(artifact.metadata);
      const sortedMetaKeys = [...metaKeys].sort();
      expect(metaKeys).toEqual(sortedMetaKeys);
    }
  });

  it('has sorted sourceFiles array', () => {
    rmSync(OUTPUT_DIR, { recursive: true, force: true });
    execSync(`node ${SCRIPT_PATH}`, { cwd: ADMIN_ROOT, stdio: 'pipe' });
    const content = readFileSync(OUTPUT_FILE, 'utf-8');
    const artifact = JSON.parse(content);

    if (artifact.sourceFiles && Array.isArray(artifact.sourceFiles)) {
      const sorted = [...artifact.sourceFiles].sort();
      expect(artifact.sourceFiles).toEqual(sorted);
    }
  });
});
