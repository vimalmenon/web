// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { readFileSync } from 'node:fs';
// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { join } from 'node:path';
// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import process from 'node:process';
import { describe, expect, it } from 'vitest';

describe('COM-1071: npm script for compliance evidence run', () => {
  const repoRoot = join(process.cwd(), '..', '..');

  it('package.json contains evidence:run script invoking the evidence runner', () => {
    const packageJsonPath = join(repoRoot, 'package.json');
    const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8'));

    expect(packageJson.scripts).toBeDefined();
    expect(packageJson.scripts['evidence:run']).toBeDefined();
    expect(packageJson.scripts['evidence:run']).toBe('node scripts/evidence-run.mjs');
  });

  it('evidence-run.mjs uses the idempotent vitest section helper', () => {
    const scriptPath = join(repoRoot, 'scripts/evidence-run.mjs');
    const scriptContent = readFileSync(scriptPath, 'utf8');

    expect(scriptContent).toContain('replaceVitestSection');
    expect(scriptContent).toContain('replaceGrepSection');
    expect(scriptContent).toContain('./evidence-section.mjs');
    expect(scriptContent).toContain('replaceVitestSection(vitestContent)');
    expect(scriptContent).not.toMatch(/appendFileSync\(EVIDENCE_FILE,\s*vitestEvidence\)/);
  });
});
