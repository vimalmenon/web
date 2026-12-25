import { describe, it, expect } from 'vitest';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SCANNER_PATH = path.join(__dirname, '../../../../scripts/recommend-component-migrations.mjs');
const OUTPUT_FILE = path.join(
  __dirname,
  '../../../../docs/component-migration-recommendations.json'
);

describe('Component Migration Recommender', () => {
  it('should run without errors', () => {
    expect(() => {
      execSync(`node ${SCANNER_PATH}`, { stdio: 'pipe' });
    }).not.toThrow();
  });

  it('should generate valid JSON output', async () => {
    execSync(`node ${SCANNER_PATH}`, { stdio: 'pipe' });

    const output = await fs.readFile(OUTPUT_FILE, 'utf-8');
    const parsed = JSON.parse(output);

    expect(parsed).toHaveProperty('generated');
    expect(parsed).toHaveProperty('summary');
    expect(parsed).toHaveProperty('recommendations');
    expect(parsed).toHaveProperty('alreadyMigrated');
    expect(parsed).toHaveProperty('skippedDomainSpecific');

    expect(parsed.summary).toHaveProperty('totalComponentsScanned');
    expect(parsed.summary).toHaveProperty('candidates');
    expect(parsed.summary).toHaveProperty('alreadyMigrated');
    expect(parsed.summary).toHaveProperty('skippedDomainSpecific');
    expect(parsed.summary).toHaveProperty('topPriority');
  });

  it('should only recommend components with >=80% similarity', async () => {
    execSync(`node ${SCANNER_PATH}`, { stdio: 'pipe' });

    const output = JSON.parse(await fs.readFile(OUTPUT_FILE, 'utf-8'));

    for (const rec of output.recommendations) {
      expect(rec.similarity).toBeGreaterThanOrEqual(80);
      expect(rec).toHaveProperty('name');
      expect(rec).toHaveProperty('path');
      expect(rec).toHaveProperty('usage');
      expect(rec).toHaveProperty('effort');
      expect(rec).toHaveProperty('priority');
      expect(rec).toHaveProperty('suggestedStory');
    }
  });

  it('should sort recommendations by priority (usage-weighted)', async () => {
    execSync(`node ${SCANNER_PATH}`, { stdio: 'pipe' });

    const output = JSON.parse(await fs.readFile(OUTPUT_FILE, 'utf-8'));
    const priorities = output.recommendations.map((r) => r.priority);

    for (let i = 1; i < priorities.length; i++) {
      expect(priorities[i - 1]).toBeGreaterThanOrEqual(priorities[i]);
    }
  });

  it('should never recommend domain-specific components', async () => {
    execSync(`node ${SCANNER_PATH}`, { stdio: 'pipe' });

    const output = JSON.parse(await fs.readFile(OUTPUT_FILE, 'utf-8'));
    const domainNames = new Set(output.skippedDomainSpecific.map((c) => c.name));

    for (const rec of output.recommendations) {
      expect(domainNames.has(rec.name)).toBe(false);
    }

    for (const name of ['StoryRow', 'PONav', 'StorySpecs', 'KpiStrip', 'PageHeader']) {
      expect(domainNames.has(name)).toBe(true);
    }
  });

  it('should track already-migrated components', async () => {
    execSync(`node ${SCANNER_PATH}`, { stdio: 'pipe' });

    const output = JSON.parse(await fs.readFile(OUTPUT_FILE, 'utf-8'));

    expect(output.alreadyMigrated.length).toBeGreaterThan(0);
    const migratedNames = output.alreadyMigrated.map((m) => m.name);
    // radix-based shadcn primitives should be marked migrated
    expect(migratedNames).toContain('Dialog');
    expect(migratedNames).toContain('DropdownMenu');
    expect(migratedNames).toContain('Popover');

    // already migrated components must not appear in recommendations
    const recNames = new Set(output.recommendations.map((r) => r.name));
    for (const migrated of migratedNames) {
      expect(recNames.has(migrated)).toBe(false);
    }
  });

  it('should include the story candidate components', async () => {
    execSync(`node ${SCANNER_PATH}`, { stdio: 'pipe' });

    const output = JSON.parse(await fs.readFile(OUTPUT_FILE, 'utf-8'));
    const recNames = output.recommendations.map((r) => r.name);

    for (const name of [
      'Avatar',
      'Tabs',
      'Breadcrumb',
      'Badge',
      'Skeleton',
      'Textarea',
      'DataTable',
    ]) {
      expect(recNames).toContain(name);
    }
  });

  it('should generate migration stories with effort estimates', async () => {
    execSync(`node ${SCANNER_PATH}`, { stdio: 'pipe' });

    const output = JSON.parse(await fs.readFile(OUTPUT_FILE, 'utf-8'));

    expect(output.recommendations.length).toBeGreaterThan(0);
    for (const rec of output.recommendations) {
      expect(rec.suggestedStory).toContain('Migrate');
      expect(rec.suggestedStory).toContain(rec.name);
      expect(['S (1-2h)', 'M (2-4h)', 'L (4-8h)']).toContain(rec.effort.replace(' + tests', ''));
    }
  });
});
