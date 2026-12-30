// @vitest-environment node

import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const __dirname = dirname(fileURLToPath(import.meta.url));
const adminDir = resolve(__dirname, '../..');
const scriptPath = resolve(adminDir, 'scripts/enumerate-compliance-inputs.mjs');

describe('complianceInputs', () => {
  it('enumeration script runs without errors', () => {
    expect(existsSync(scriptPath)).toBe(true);
    const output = execSync(`node ${scriptPath}`, { encoding: 'utf-8', cwd: adminDir });
    expect(output.trim().length).toBeGreaterThan(0);
  });

  it('includes all .tsx files from src/', () => {
    const output = execSync(`node ${scriptPath}`, { encoding: 'utf-8', cwd: adminDir });
    const lines = output.trim().split('\n');

    // Check that we have .tsx files
    const tsxFiles = lines.filter((line) => line.endsWith('.tsx'));
    expect(tsxFiles.length).toBeGreaterThan(0);

    // All .tsx files should start with src/
    for (const file of tsxFiles) {
      expect(file.startsWith('src/')).toBe(true);
    }
  });

  it('includes all fixed non-TSX inputs', () => {
    const output = execSync(`node ${scriptPath}`, { encoding: 'utf-8', cwd: adminDir });
    const lines = output.trim().split('\n');

    const requiredInputs = [
      'src/index.css',
      'src/lib/focusRing.ts',
      'index.html',
      'dist/index.html',
      'public/service-worker.template.js',
    ];

    for (const input of requiredInputs) {
      expect(lines).toContain(input);
    }
  });

  it('output is deterministically sorted', () => {
    const output = execSync(`node ${scriptPath}`, { encoding: 'utf-8', cwd: adminDir });
    const lines = output.trim().split('\n');
    const sorted = [...lines].sort();

    expect(lines).toEqual(sorted);
  });
});
