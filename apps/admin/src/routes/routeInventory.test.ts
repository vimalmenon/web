// @ts-expect-error The admin app does not include Node typings; these are test-only imports.
import { execFileSync, spawnSync } from 'node:child_process';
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
import * as routeInventory from '../../../../scripts/route-inventory-check.mjs';

const {
  formatFindings,
  parseManifestText,
  parseRedirectSource,
  parseRouteSource,
  runCheck,
  validateInventory,
} = routeInventory;

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const scriptPath = path.join(repoRoot, 'scripts/route-inventory-check.mjs');
const nodeProcess = (globalThis as typeof globalThis & { process: { execPath: string } }).process;
const tempDirectories: string[] = [];

afterEach(() => {
  for (const directory of tempDirectories.splice(0))
    fs.rmSync(directory, { recursive: true, force: true });
});

describe('route inventory parsers', () => {
  it('parses, normalizes, deduplicates, sorts, and filters route declarations', () => {
    expect(
      parseRouteSource(`
        <Route
          path="/z/"
          element={<Z />}
        />
        <Route path='/a' element={<A />} />
        <Route path="*" element={<Fallback />} />
        <Route path={generatedPath} element={<Generated />} />
        <Route path="/z" element={<Z />} />
      `)
    ).toEqual(['/a', '/z']);
  });

  it('parses sorted redirect pairs and preserves query strings', () => {
    expect(
      parseRedirectSource(`
        { from: '/z/', to: "/target?tab=z", description: 'Z' },
        { from: "/a", description: "A", to: '/target?tab=a' },
      `)
    ).toEqual([
      { from: '/a', to: '/target?tab=a' },
      { from: '/z', to: '/target?tab=z' },
    ]);
  });

  it('parses valid manifests and rejects invalid JSON and shapes', () => {
    expect(parseManifestText('{"routes":[]}')).toEqual({ routes: [] });
    expect(() => parseManifestText('{')).toThrow('invalid manifest JSON');
    expect(() => parseManifestText('{"routes":{}}')).toThrow(
      'expected an object with a routes array'
    );
  });
});

const redirects = [
  { from: '/old', to: '/new' },
  { from: '/legacy', to: '/new?tab=x' },
];
const liveRoutes = ['/'];
const validManifest = {
  routes: [
    { path: '/', navGroup: 'Overview', classification: 'keep', owner: 'Admin Platform' },
    {
      path: '/old',
      navGroup: 'Overview',
      classification: 'redirect',
      target: '/new',
      owner: 'Admin Platform',
    },
    {
      path: '/legacy',
      navGroup: 'Overview',
      classification: 'redirect',
      target: '/new?tab=x',
      owner: 'Admin Platform',
    },
  ],
};

function findingsFor(routes: unknown[]) {
  return validateInventory({ liveRoutes, redirects, manifest: { routes } });
}

describe('validateInventory', () => {
  it('accepts a fully classified consistent inventory', () => {
    expect(validateInventory({ liveRoutes, redirects, manifest: validManifest })).toEqual([]);
  });

  it('finds missing entries and fields', () => {
    expect(findingsFor([{ path: '/', navGroup: 'Overview', classification: 'keep' }])).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: '/old', reason: 'missing manifest entry' }),
        expect.objectContaining({ path: '/legacy', reason: 'missing manifest entry' }),
      ])
    );
    expect(findingsFor([{ path: '/x', classification: 'keep' }])).toEqual(
      expect.arrayContaining([{ path: '/x', field: 'navGroup', reason: 'missing nav-group' }])
    );
    expect(findingsFor([{ path: '/x', navGroup: 'X' }])).toEqual(
      expect.arrayContaining([
        { path: '/x', field: 'classification', reason: 'missing classification' },
      ])
    );
    expect(findingsFor([{ path: '/x', navGroup: 'X', classification: 'weird' }])).toEqual(
      expect.arrayContaining([
        { path: '/x', field: 'classification', reason: 'invalid classification "weird"' },
      ])
    );
  });

  it('finds missing targets, stale and duplicate entries, and mismatches', () => {
    expect(
      findingsFor([
        { path: '/old', navGroup: 'X', classification: 'merge' },
        { path: '/legacy', navGroup: 'X', classification: 'redirect' },
        { path: '/gone', navGroup: 'X', classification: 'keep' },
        { path: '/gone', navGroup: 'X', classification: 'keep' },
      ])
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: '/old', reason: 'missing target for merge' }),
        expect.objectContaining({ path: '/legacy', reason: 'missing target for redirect' }),
        expect.objectContaining({ path: '/gone', reason: 'stale entry (removed route)' }),
        expect.objectContaining({ path: '/gone', reason: 'duplicate manifest entry' }),
      ])
    );
    expect(
      findingsFor([{ path: '/old', navGroup: 'X', classification: 'redirect', target: '/wrong' }])
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          path: '/old',
          reason: 'redirect target mismatch (expected /new)',
        }),
      ])
    );
  });

  it('requires a non-empty string owner for every manifest entry', () => {
    for (const owner of [undefined, '', '   ', 42]) {
      const entry = {
        path: '/x',
        navGroup: 'X',
        classification: 'keep',
        ...(owner === undefined ? {} : { owner }),
      };
      expect(findingsFor([entry])).toEqual(
        expect.arrayContaining([{ path: '/x', field: 'owner', reason: 'missing owner' }])
      );
    }
  });

  it('sorts and formats findings deterministically', () => {
    const findings = findingsFor([
      { path: '/z', navGroup: 'X', classification: 'weird' },
      { path: '/a', navGroup: 'X', classification: 'weird' },
    ]);
    const lines = findings.map(
      (finding: { path: string; reason: string }) => `${finding.path}: ${finding.reason}`
    );
    expect(lines).toEqual([...lines].sort());
    expect(formatFindings(findings)).toBe(lines.join('\n'));
  });
});

function writeFixture(inventory = validManifest) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'route-inventory-'));
  tempDirectories.push(directory);
  const appPath = path.join(directory, 'App.tsx');
  const redirectsPath = path.join(directory, 'redirects.tsx');
  const inventoryPath = path.join(directory, 'inventory.json');
  fs.writeFileSync(appPath, '<Route path="/" /><Route path="/new-page" /><Route path="*" />');
  fs.writeFileSync(redirectsPath, "{ from: '/old', to: '/new', description: 'old' }");
  fs.writeFileSync(inventoryPath, JSON.stringify(inventory));
  return { appPath, redirectsPath, inventoryPath };
}

describe('runCheck and CLI', () => {
  it('checks temporary fixtures for pass and failure modes', () => {
    const paths = writeFixture({
      routes: [
        { path: '/', navGroup: 'Overview', classification: 'keep', owner: 'Admin Platform' },
        {
          path: '/new-page',
          navGroup: 'Overview',
          classification: 'keep',
          owner: 'Admin Platform',
        },
        {
          path: '/old',
          navGroup: 'Overview',
          classification: 'redirect',
          target: '/new',
          owner: 'Admin Platform',
        },
      ],
    });
    const pass = runCheck(paths);
    expect(pass).toMatchObject({
      ok: true,
      exitCode: 0,
      routeCount: 3,
      liveCount: 2,
      redirectCount: 1,
    });
    expect(pass.output).toContain('3 routes classified');

    fs.writeFileSync(
      paths.inventoryPath,
      JSON.stringify({ routes: [{ path: '/', navGroup: 'X' }] })
    );
    const failure = runCheck(paths);
    expect(failure).toMatchObject({ ok: false, exitCode: 1 });
    expect(failure.output).toContain('/new-page: missing manifest entry');
  });

  it('returns real CLI exit codes for fixture and committed checks', () => {
    const paths = writeFixture({
      routes: [
        { path: '/', navGroup: 'Overview', classification: 'keep', owner: 'Admin Platform' },
        {
          path: '/new-page',
          navGroup: 'Overview',
          classification: 'keep',
          owner: 'Admin Platform',
        },
        {
          path: '/old',
          navGroup: 'Overview',
          classification: 'redirect',
          target: '/new',
          owner: 'Admin Platform',
        },
      ],
    });
    const pass = spawnSync(
      nodeProcess.execPath,
      [
        scriptPath,
        '--app',
        paths.appPath,
        '--redirects',
        paths.redirectsPath,
        '--inventory',
        paths.inventoryPath,
      ],
      { encoding: 'utf8' }
    );
    expect(pass.status).toBe(0);
    expect(pass.stdout).toContain('3 routes classified');

    fs.writeFileSync(
      paths.inventoryPath,
      JSON.stringify({ routes: [{ path: '/', navGroup: 'X' }] })
    );
    const failure = spawnSync(
      nodeProcess.execPath,
      [
        scriptPath,
        `--app=${paths.appPath}`,
        `--redirects=${paths.redirectsPath}`,
        `--inventory=${paths.inventoryPath}`,
      ],
      { encoding: 'utf8' }
    );
    expect(failure.status).toBe(1);
    expect(failure.stdout).toContain('/new-page: missing manifest entry');

    const committed = spawnSync(nodeProcess.execPath, [scriptPath], {
      cwd: repoRoot,
      encoding: 'utf8',
    });
    expect(committed.status).toBe(0);
    expect(committed.stdout).toMatch(/Route inventory check passed: \d+ routes classified/);
  });

  it('keeps the living route-inventory document in sync with the manifest', () => {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(repoRoot, 'apps/admin/route-inventory.json'), 'utf8')
    ) as {
      routes: {
        path: string;
        navGroup: string;
        classification: string;
        owner: string;
        target?: string;
      }[];
    };
    const doc = fs.readFileSync(path.join(repoRoot, 'apps/admin/docs/route-inventory.md'), 'utf8');

    expect(doc).toContain('COM-908');
    expect(doc).toContain('../route-inventory.json');
    expect(doc).toContain('../../../scripts/route-inventory-check.mjs');
    for (const classification of ['keep', 'merge', 'redirect', 'retire']) {
      expect(doc).toContain(`\`${classification}\``);
    }

    const inventorySection = doc.split('## Inventory')[1] ?? '';
    const rows = inventorySection
      .split('\n')
      .filter((line: string) => line.startsWith('| `'))
      .map((line: string) =>
        line
          .split('|')
          .slice(1, -1)
          .map((cell: string) => cell.trim().replace(/^`|`$/g, ''))
      );

    const expected = manifest.routes.map((entry) => [
      entry.path,
      entry.navGroup,
      entry.classification,
      entry.owner,
      entry.target ?? (entry.classification === 'retire' ? '—' : entry.path),
    ]);
    expect(rows).toEqual(expected);
    expect(new Set(rows.map((row: string[]) => row[0])).size).toBe(rows.length);
  });

  it('anchors the committed manifest to the live route sources', () => {
    const result = runCheck();
    expect(result.ok).toBe(true);
    const manifest = JSON.parse(
      fs.readFileSync(path.join(repoRoot, 'apps/admin/route-inventory.json'), 'utf8')
    );
    expect(manifest.schemaVersion).toBe(1);
    expect(manifest.routes).toHaveLength(69);
    expect(
      execFileSync(nodeProcess.execPath, [scriptPath], { cwd: repoRoot, encoding: 'utf8' })
    ).toMatch(/Route inventory check passed: 69 routes classified/);
  });
});
