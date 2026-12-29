// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const evidenceRunPath = new URL('../../../../scripts/evidence-run.mjs', import.meta.url);
const grepEvidencePath = new URL('../../../../scripts/grep-evidence.mjs', import.meta.url);

describe('evidence-run.mjs', () => {
  it('invokes grep-evidence.mjs only after the vitest step finishes', () => {
    const source = readFileSync(evidenceRunPath, 'utf8');

    const vitestIndex = source.indexOf('vitest');
    const grepIndex = source.indexOf('grep-evidence.mjs');
    expect(vitestIndex).toBeGreaterThan(-1);
    expect(grepIndex).toBeGreaterThan(-1);
    expect(vitestIndex).toBeLessThan(grepIndex);
  });

  it('appends grep output to the same evidence file under a grep section header', () => {
    const source = readFileSync(evidenceRunPath, 'utf8');

    expect(source).toContain('EVIDENCE_FILE');
    expect(source).toContain('appendFileSync(EVIDENCE_FILE');
    expect(source).toContain('=== GREP EVIDENCE ===');
    expect(source).toContain('=== VITEST EVIDENCE ===');
  });

  it('contains a grep section header after the vitest section', () => {
    const source = readFileSync(evidenceRunPath, 'utf8');

    const vitestHeaderIndex = source.indexOf('=== VITEST EVIDENCE ===');
    const grepHeaderIndex = source.indexOf('=== GREP EVIDENCE ===');
    expect(vitestHeaderIndex).toBeGreaterThan(-1);
    expect(grepHeaderIndex).toBeGreaterThan(-1);
    expect(vitestHeaderIndex).toBeLessThan(grepHeaderIndex);
  });
});

describe('grep-evidence.mjs', () => {
  it('outputs grep-based evidence to stdout', () => {
    const source = readFileSync(grepEvidencePath, 'utf8');

    expect(source).toMatch(/process\.stdout\.write|console\.log/);
    expect(source).not.toContain('appendFileSync');
    expect(source).not.toContain('writeFileSync');
  });

  it('collects grep/find evidence about compliance-tests directory', () => {
    const source = readFileSync(grepEvidencePath, 'utf8');

    expect(source).toContain('execSync');
    expect(source).toContain('compliance-tests');
  });
});
