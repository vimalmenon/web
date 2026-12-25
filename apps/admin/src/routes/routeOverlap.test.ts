// @ts-expect-error The admin app does not include Node typings; these are test-only imports.
import { spawnSync } from 'node:child_process';
// @ts-expect-error The admin app does not include Node typings; these are test-only imports.
import fs from 'node:fs';
// @ts-expect-error The admin app does not include Node typings; these are test-only imports.
import os from 'node:os';
// @ts-expect-error The admin app does not include Node typings; these are test-only imports.
import path from 'node:path';
// @ts-expect-error The admin app does not include Node typings; these are test-only imports.
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
// @ts-expect-error The checked script is an intentionally dependency-free JavaScript module.
import * as overlap from '../../../../scripts/route-overlap-audit.mjs';

const {
  buildRouteOverlapReport,
  extractDataSources,
  extractKpiStrip,
  extractPrimaryHeading,
  formatOverlapReport,
  isDataSourceName,
  parseRouteElements,
  runCli,
} = overlap;
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const scriptPath = path.join(repoRoot, 'scripts/route-overlap-audit.mjs');
const nodeProcess = (globalThis as typeof globalThis & { process: { execPath: string } }).process;
const tempDirectories: string[] = [];

afterEach(() => {
  for (const directory of tempDirectories.splice(0)) {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

describe('route overlap parsers', () => {
  it('parses, filters, normalizes, deduplicates, and sorts route elements', () => {
    expect(
      parseRouteElements(`
        <Route element={<Z />} path="/z/" />
        <Route
          path='/a'
          element={
            <A />
          }
        />
        <Route path="*" element={<Fallback />} />
        <Route path="/generated" element={buildRedirectRoutes()} />
        <Route path="/skip" element={<Navigate to="/" />} />
        <Route path="/z" element={<Z />} />
      `)
    ).toEqual([
      { path: '/a', component: 'A' },
      { path: '/z', component: 'Z' },
    ]);
  });

  it('extracts literal PageHeader or heading text', () => {
    expect(extractPrimaryHeading('<PageHeader title=" Overview   page " />')).toBe('Overview page');
    expect(extractPrimaryHeading("<PageHeader title='Single' />")).toBe('Single');
    expect(extractPrimaryHeading('<PageHeader title={"Expression"} />')).toBe('Expression');
    expect(extractPrimaryHeading('<h1><span>Fallback</span>   heading</h1>')).toBe(
      'Fallback heading'
    );
    expect(extractPrimaryHeading('<h2>Second heading</h2>')).toBe('Second heading');
    expect(extractPrimaryHeading('<div>No heading</div>')).toBeNull();
  });

  it('extracts KPI labels from inline and named arrays', () => {
    expect(
      extractKpiStrip(`<KpiStrip items={[{ label: ' Z ' }, { label: "A" }, { label: 'A' }]} />`)
    ).toEqual(['A', 'Z']);
    expect(
      extractKpiStrip(`
        const kpis = [{ label: ' B ' }, { label: 'A' }];
        <KpiStrip items={kpis} />
      `)
    ).toEqual(['A', 'B']);
    expect(extractKpiStrip('<div />')).toEqual([]);
    expect(extractKpiStrip('<KpiStrip items={unknown} />')).toEqual(['KpiStrip']);
  });
});

describe('route overlap data source analysis', () => {
  it('recognizes data access names and excludes formatting and UI helpers', () => {
    expect(isDataSourceName('useBacklog')).toBe(true);
    expect(isDataSourceName('getBacklog')).toBe(true);
    expect(isDataSourceName('suggestNext')).toBe(true);
    expect(isDataSourceName('create')).toBe(true);
    expect(isDataSourceName('formatTime')).toBe(false);
    expect(isDataSourceName('buildQuery')).toBe(false);
    expect(isDataSourceName('isReady')).toBe(false);
    expect(isDataSourceName('sourceIcon')).toBe(false);
  });

  it('counts called value imports, excludes types and generic helpers, and recurses safely', () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'route-overlap-sources-'));
    tempDirectories.push(directory);
    const page = path.join(directory, 'Page.tsx');
    const child = path.join(directory, 'Child.tsx');
    fs.writeFileSync(
      page,
      `
        import {
          getBacklog,
          suggestNext,
          formatTime,
          formatDate,
          unused,
          apiHeaders,
          freshness,
        } from '../lib/helios';
        import type { Typed } from '../lib/helios';
        import Child from './Child';
        getBacklog();
        suggestNext();
        formatTime();
        formatDate();
        apiHeaders();
        Child();
      `
    );
    fs.writeFileSync(
      child,
      `
        import { getAlerts } from '../lib/helios';
        import Page from './Page';
        getAlerts();
        Page();
      `
    );
    expect([...extractDataSources(page, fs.readFileSync(page, 'utf8'))].sort()).toEqual([
      'helios.getAlerts',
      'helios.getBacklog',
      'helios.suggestNext',
    ]);
  });

  it('does not count imports that are only mentioned in test files or not called', () => {
    const file = path.join(os.tmpdir(), 'route-overlap-source.ts');
    const source = `
      import { getBacklog, getAlerts } from './lib/helios';
      getBacklog;
    `;
    expect([...extractDataSources(file, source)]).toEqual([]);
  });
});

function writeFixture({
  app,
  pages,
  routes,
}: {
  app: string;
  pages: Record<string, string>;
  routes: Array<{ path: string; classification?: string }>;
}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'route-overlap-fixture-'));
  tempDirectories.push(root);
  fs.mkdirSync(path.join(root, 'apps/admin/src/pages'), { recursive: true });
  fs.writeFileSync(path.join(root, 'apps/admin/src/App.tsx'), app);
  for (const [file, source] of Object.entries(pages)) {
    fs.writeFileSync(path.join(root, 'apps/admin/src/pages', file), source);
  }
  fs.writeFileSync(
    path.join(root, 'apps/admin/route-inventory.json'),
    JSON.stringify({ schemaVersion: 1, routes })
  );
  return root;
}

const page = (body: string) => `
  import { getBacklog } from '../lib/helios';
  export default function Page() { getBacklog(); return <>{${body}}</>; }
`;

describe('buildRouteOverlapReport and formatting', () => {
  it('reports heading, KPI, and data source overlaps with classifications', () => {
    const root = writeFixture({
      app: `
        import A from './pages/A';
        import B from './pages/B';
        import C from './pages/C';
        import D from './pages/D';
        <Route path="/a" element={<A />} />
        <Route path="/b" element={<B />} />
        <Route path="/c" element={<C />} />
        <Route path="/d" element={<D />} />
      `,
      pages: {
        'A.tsx': page('<PageHeader title="Same" /><KpiStrip items={[{ label: "One" }]} />'),
        'B.tsx': page('<PageHeader title={"Same"} /><KpiStrip items={[{ label: "One" }]} />'),
        'C.tsx': page('<PageHeader title="Different" />'),
        'D.tsx': page('<PageHeader title="Same" />'),
      },
      routes: [
        { path: '/a', classification: 'keep' },
        { path: '/b', classification: 'keep' },
        { path: '/c', classification: 'merge' },
      ],
    });
    const report = buildRouteOverlapReport({ root });
    expect(report.routesAnalyzed).toBe(4);
    expect(report.overlapCandidates).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          routes: ['/a', '/b'],
          reasons: ['shared-heading', 'shared-kpi-strip', 'shared-data-source'],
          sharedHeading: 'Same',
          sharedKpiStrip: ['One'],
          sharedDataSources: ['helios.getBacklog'],
        }),
        expect.objectContaining({
          routes: ['/a', '/c'],
          reasons: ['shared-data-source'],
        }),
        expect.objectContaining({
          routes: ['/a', '/d'],
          reasons: ['shared-heading', 'shared-data-source'],
          classifications: { '/a': 'keep', '/d': 'unclassified' },
        }),
      ])
    );
    expect(
      report.overlapCandidates.map((candidate: { routes: string[] }) => candidate.routes)
    ).toEqual(
      [...report.overlapCandidates.map((candidate: { routes: string[] }) => candidate.routes)].sort(
        (a, b) => `${a[0]}${a[1]}`.localeCompare(`${b[0]}${b[1]}`)
      )
    );
    expect(report.overlapCandidates[0].classificationHint).toContain('merge/redirect');
  });

  it('omits distinct routes and formats empty and populated reports', () => {
    const empty = { schemaVersion: 1 as const, routesAnalyzed: 2, overlapCandidates: [] };
    expect(formatOverlapReport(empty)).toContain('2 live routes analyzed, 0 overlap candidate(s).');
    expect(formatOverlapReport(empty)).toContain('No overlapping routes detected.');
    const report = {
      schemaVersion: 1 as const,
      routesAnalyzed: 2,
      overlapCandidates: [
        {
          routes: ['/a', '/b'],
          classifications: { '/a': 'keep', '/b': 'merge' },
          reasons: ['shared-heading'],
          sharedHeading: 'Overview',
          sharedKpiStrip: [],
          sharedDataSources: [],
          classificationHint: 'Candidate for merge/redirect',
        },
      ],
    };
    expect(formatOverlapReport(report)).toContain(
      '- /a (keep) ~ /b (merge): shared heading "Overview"'
    );
  });
});

describe('route overlap CLI and committed report', () => {
  it('accepts root forms, JSON, output files, and reports read errors', () => {
    const root = writeFixture({
      app: `
        import A from './pages/A';
        import B from './pages/B';
        <Route path="/a" element={<A />} />
        <Route path="/b" element={<B />} />
      `,
      pages: {
        'A.tsx': '<PageHeader title="Same" />',
        'B.tsx': '<PageHeader title="Same" />',
      },
      routes: [
        { path: '/a', classification: 'keep' },
        { path: '/b', classification: 'keep' },
      ],
    });
    const human = spawnSync(nodeProcess.execPath, [scriptPath, '--root', root], {
      encoding: 'utf8',
    });
    expect(human.status).toBe(0);
    expect(human.stdout).toContain('Route overlap audit — 2 live routes analyzed');
    const json = spawnSync(nodeProcess.execPath, [scriptPath, `--root=${root}`, '--json'], {
      encoding: 'utf8',
    });
    expect(json.status).toBe(0);
    expect(JSON.parse(json.stdout)).toEqual(buildRouteOverlapReport({ root }));
    const outputPath = path.join(root, 'nested', 'report.json');
    const output = spawnSync(
      nodeProcess.execPath,
      [scriptPath, '--root', root, '--out', outputPath],
      { encoding: 'utf8' }
    );
    expect(output.status).toBe(0);
    expect(JSON.parse(fs.readFileSync(outputPath, 'utf8'))).toEqual(
      buildRouteOverlapReport({ root })
    );
    const missing = spawnSync(
      nodeProcess.execPath,
      [scriptPath, '--root', path.join(root, 'missing')],
      {
        encoding: 'utf8',
      }
    );
    expect(missing.status).toBe(2);
    expect(missing.stderr).toMatch(/^route-overlap-audit:/);
  });

  it('anchors the committed report to the current live routes', () => {
    const reportPath = path.join(repoRoot, 'apps/admin/route-overlap-report.json');
    const committed = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
    const generated = JSON.parse(
      spawnSync(nodeProcess.execPath, [scriptPath, '--json'], {
        cwd: repoRoot,
        encoding: 'utf8',
      }).stdout
    );
    expect(generated).toEqual(committed);
    expect(committed).toEqual(buildRouteOverlapReport());
    expect(committed.schemaVersion).toBe(1);
    expect(committed.routesAnalyzed).toBe(53);
    for (const candidate of committed.overlapCandidates) {
      expect(candidate.routes[0].localeCompare(candidate.routes[1])).toBeLessThan(0);
      expect(candidate.reasons).not.toHaveLength(0);
      expect(candidate.reasons).toEqual([
        ...(candidate.sharedHeading ? ['shared-heading'] : []),
        ...(candidate.sharedKpiStrip.length ? ['shared-kpi-strip'] : []),
        ...(candidate.sharedDataSources.length ? ['shared-data-source'] : []),
      ]);
      expect(candidate.classifications).toBeDefined();
      expect(candidate.classificationHint).toContain('classification');
    }
  });

  it('supports runCli without side effects on import', () => {
    const output: string[] = [];
    const errors: string[] = [];
    expect(
      runCli(['--root', path.join(repoRoot, 'missing')], {
        stdout: (value: string) => output.push(value),
        stderr: (value: string) => errors.push(value),
      })
    ).toBe(2);
    expect(output).toEqual([]);
    expect(errors[0]).toMatch(/^route-overlap-audit:/);
  });
});
