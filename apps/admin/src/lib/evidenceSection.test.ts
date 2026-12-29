// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { tmpdir } from 'node:os';
// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('evidence-section helper', () => {
  let tempDir: string;
  let evidenceFile: string;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'evidence-section-test-'));
    evidenceFile = join(tempDir, 'compliance-evidence.txt');
  });

  afterEach(async () => {
    // Clean up temp files
    try {
      const fs = await import('node:fs');
      fs.unlinkSync(evidenceFile);
      fs.rmdirSync(tempDir);
    } catch {
      // Ignore cleanup errors
    }
  });

  it('exports constants for evidence file path and markers', async () => {
    const mod = await import('../../../../scripts/evidence-section.mjs');

    expect(mod.EVIDENCE_FILE_PATH).toMatch(/compliance-evidence\.txt$/);
    expect(mod.VITEST_START_MARKER).toBe('## Vitest Evidence');
    expect(mod.VITEST_END_MARKER).toBe('## Grep Evidence');
  });

  it('appends vitest section when no section exists', async () => {
    writeFileSync(evidenceFile, '# Initial content\n', 'utf8');

    const mod = await import('../../../../scripts/evidence-section.mjs');
    // @ts-expect-error Optional parameter not in type definitions
    mod.replaceVitestSection('Test content line 1\nTest content line 2', evidenceFile);

    const result = readFileSync(evidenceFile, 'utf8');
    expect(result).toContain('## Vitest Evidence');
    expect(result).toContain('Test content line 1');
    expect(result).toContain('Test content line 2');
    expect(result).toContain('# Initial content');
  });

  it('is idempotent: calling twice with same content leaves exactly one vitest section', async () => {
    writeFileSync(evidenceFile, '# Initial content\n', 'utf8');

    const mod = await import('../../../../scripts/evidence-section.mjs');
    const content = 'Test content line 1\nTest content line 2';
    // @ts-expect-error Optional parameter not in type definitions
    mod.replaceVitestSection(content, evidenceFile);
    // @ts-expect-error Optional parameter not in type definitions
    mod.replaceVitestSection(content, evidenceFile);

    const result = readFileSync(evidenceFile, 'utf8');
    const vitestCount = (result.match(/## Vitest Evidence/g) || []).length;

    expect(vitestCount).toBe(1);
    expect(result).toContain('Test content line 1');
    expect(result).toContain('Test content line 2');
  });

  it('replaces existing vitest section when grep section exists', async () => {
    const initial =
      '# Initial\n\n## Vitest Evidence\n\nOld content\n\n## Grep Evidence\n\nGrep content\n';
    writeFileSync(evidenceFile, initial, 'utf8');

    const mod = await import('../../../../scripts/evidence-section.mjs');
    // @ts-expect-error Optional parameter not in type definitions
    mod.replaceVitestSection('New content', evidenceFile);

    const result = readFileSync(evidenceFile, 'utf8');
    expect(result).not.toContain('Old content');
    expect(result).toContain('New content');
    expect(result).toContain('## Grep Evidence');
    expect(result).toContain('Grep content');
    expect(result).toContain('# Initial');
  });

  it('inserts vitest section before grep section when vitest is missing', async () => {
    const initial = '# Initial\n\n## Grep Evidence\n\nGrep content\n';
    writeFileSync(evidenceFile, initial, 'utf8');

    const mod = await import('../../../../scripts/evidence-section.mjs');
    // @ts-expect-error Optional parameter not in type definitions
    mod.replaceVitestSection('New content', evidenceFile);

    const result = readFileSync(evidenceFile, 'utf8');
    const vitestIndex = result.indexOf('## Vitest Evidence');
    const grepIndex = result.indexOf('## Grep Evidence');

    expect(vitestIndex).toBeGreaterThan(-1);
    expect(grepIndex).toBeGreaterThan(vitestIndex);
    expect(result).toContain('New content');
    expect(result).toContain('Grep content');
  });

  it('updates section content to latest output on re-run and maintains single marker', async () => {
    writeFileSync(evidenceFile, '# Initial content\n', 'utf8');

    const mod = await import('../../../../scripts/evidence-section.mjs');

    // First write with initial content
    const firstContent = 'First run output\nLine 2 of first run';
    mod.replaceVitestSection(firstContent, evidenceFile);

    // Second write with updated content
    const secondContent = 'Second run output\nLine 2 of second run\nLine 3 of second run';
    mod.replaceVitestSection(secondContent, evidenceFile);

    const result = readFileSync(evidenceFile, 'utf8');

    // Assert vitest section appears exactly once
    const vitestCount = (result.match(/## Vitest Evidence/g) || []).length;
    expect(vitestCount).toBe(1);

    // Assert content is updated to latest output
    expect(result).not.toContain('First run output');
    expect(result).not.toContain('Line 2 of first run');
    expect(result).toContain('Second run output');
    expect(result).toContain('Line 2 of second run');
    expect(result).toContain('Line 3 of second run');

    // Assert initial content is preserved
    expect(result).toContain('# Initial content');
  });
});
