// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { readFileSync } from 'node:fs';
// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('evidence-run.mjs', () => {
  it('invokes grep-evidence.mjs only after the vitest step finishes', () => {
    // Read the evidence-run.mjs source
    const evidenceRunPath = join(process.cwd(), '..', '..', 'scripts', 'evidence-run.mjs');
    const source = readFileSync(evidenceRunPath, 'utf8');

    // Verify vitest runs first
    const vitestIndex = source.indexOf('vitest');
    const grepIndex = source.indexOf('grep-evidence.mjs');
    expect(vitestIndex).toBeGreaterThan(-1);
    expect(grepIndex).toBeGreaterThan(-1);
    expect(vitestIndex).toBeLessThan(grepIndex);
  });

  it('appends grep output to the same evidence file under a grep section header', () => {
    const evidenceRunPath = join(process.cwd(), '..', '..', 'scripts', 'evidence-run.mjs');
    const source = readFileSync(evidenceRunPath, 'utf8');
    const helperPath = join(process.cwd(), '..', '..', 'scripts', 'evidence-section.mjs');
    const helper = readFileSync(helperPath, 'utf8');

    // Verify both vitest and grep outputs are written to the same file via the helper
    expect(source).toContain('EVIDENCE_FILE');
    expect(source).toContain('replaceVitestSection(vitestContent)');
    expect(source).toContain('replaceGrepSection(grepContent)');
    expect(helper).toContain('## Grep Evidence');
    expect(helper).toContain('## Vitest Evidence');
  });

  it('contains a grep section header after the vitest section', () => {
    const evidenceRunPath = join(process.cwd(), '..', '..', 'scripts', 'evidence-run.mjs');
    const source = readFileSync(evidenceRunPath, 'utf8');

    const vitestIndex = source.indexOf('replaceVitestSection(vitestContent)');
    const grepIndex = source.indexOf('replaceGrepSection(grepContent)');
    expect(vitestIndex).toBeGreaterThan(-1);
    expect(grepIndex).toBeGreaterThan(-1);
    expect(vitestIndex).toBeLessThan(grepIndex);
  });

  it('tracks both vitest and grep-evidence exit codes and propagates a non-zero exit', () => {
    const evidenceRunPath = join(process.cwd(), '..', '..', 'scripts', 'evidence-run.mjs');
    const source = readFileSync(evidenceRunPath, 'utf8');

    expect(source).toContain('const vitestExitCode = vitestResult.status ?? 1');
    expect(source).toContain('const grepExitCode = grepResult.status ?? 1');
    expect(source).toContain(
      'const exitCode = vitestExitCode !== 0 ? vitestExitCode : grepExitCode'
    );
    expect(source).toContain('process.exitCode = exitCode');
  });

  it('runs the grep step even when vitest fails and records both exit codes', () => {
    const evidenceRunPath = join(process.cwd(), '..', '..', 'scripts', 'evidence-run.mjs');
    const source = readFileSync(evidenceRunPath, 'utf8');

    // The vitest step is evaluated before the grep step, and a failed vitest
    // result must not short-circuit before grep evidence is collected.
    expect(source.indexOf('vitestResult = spawnSync')).toBeLessThan(
      source.indexOf('grepResult = spawnSync')
    );
    expect(source).not.toMatch(
      /if\s*\(\s*vitestExitCode\s*!==\s*0\s*\)\s*\{?[\s\S]{0,80}(process\.exit|return)/
    );

    // Both exit codes are recorded in the console summary and evidence file.
    expect(source).toContain('Vitest exit code: ${vitestExitCode}');
    expect(source).toContain('Grep evidence exit code: ${grepExitCode}');
    expect(source).toContain('Exit code: ${vitestExitCode}');
    expect(source).toContain('Exit code: ${grepExitCode}');
  });
});

describe('grep-evidence.mjs', () => {
  it('outputs grep-based evidence to stdout', () => {
    const grepEvidencePath = join(process.cwd(), '..', '..', 'scripts', 'grep-evidence.mjs');
    const source = readFileSync(grepEvidencePath, 'utf8');

    // Verify it uses process.stdout.write or console.log
    expect(source).toMatch(/process\.stdout\.write|console\.log/);
    // Verify it doesn't write to file directly (that's evidence-run's job)
    expect(source).not.toContain('appendFileSync');
    expect(source).not.toContain('writeFileSync');
  });

  it('collects grep/find evidence about compliance-tests directory', () => {
    const grepEvidencePath = join(process.cwd(), '..', '..', 'scripts', 'grep-evidence.mjs');
    const source = readFileSync(grepEvidencePath, 'utf8');

    // Verify it runs grep/find commands
    expect(source).toContain('execSync');
    expect(source).toContain('compliance-tests');
  });
});

describe('package.json evidence-run script (COM-1062)', () => {
  it('contains a script entry that runs scripts/evidence-run.mjs', () => {
    const packageJsonPath = join(process.cwd(), '..', '..', 'package.json');
    const pkg = JSON.parse(readFileSync(packageJsonPath, 'utf8')) as {
      scripts?: Record<string, string>;
    };
    const script = pkg.scripts?.['evidence:run'];
    expect(script).toBeDefined();
    expect(script).toContain('scripts/evidence-run.mjs');
  });

  it('script target runs vitest then grep evidence and writes the combined evidence file', () => {
    const packageJsonPath = join(process.cwd(), '..', '..', 'package.json');
    const pkg = JSON.parse(readFileSync(packageJsonPath, 'utf8')) as {
      scripts?: Record<string, string>;
    };
    const script = pkg.scripts?.['evidence:run'] ?? '';
    expect(script.startsWith('node scripts/evidence-run.mjs')).toBe(true);

    const evidenceRunPath = join(process.cwd(), '..', '..', 'scripts', 'evidence-run.mjs');
    const source = readFileSync(evidenceRunPath, 'utf8');
    expect(source).toContain('replaceVitestSection');
    expect(source).toContain('replaceGrepSection');
    expect(source).toContain('./evidence-section.mjs');
    expect(source).toContain('grep-evidence.mjs');
  });
});
