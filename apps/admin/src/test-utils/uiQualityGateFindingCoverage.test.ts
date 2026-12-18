// @vitest-environment node

// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CHANGED_COMPONENT_PATHS } from '../changed-components.manifest';
import {
  countFindingMarkers,
  UI_QUALITY_GATE_FINDING_MARKER,
  validateFindingCoverage,
  type ComponentStub,
} from './uiQualityGateFindingCoverage';

const repoRoot = new URL('../../../../', import.meta.url);
const currentStubs: ComponentStub[] = CHANGED_COMPONENT_PATHS.map((path) => ({
  path,
  source: readFileSync(new URL(path, repoRoot), 'utf8'),
  violations: [],
}));

const fooPath = 'apps/admin/src/components/Foo.tsx';
const finding = `// ${UI_QUALITY_GATE_FINDING_MARKER} mobile-first-375): Foo.tsx - one`;

describe('validateFindingCoverage', () => {
  it('passes against the current stub set with no violations or findings', () => {
    expect(validateFindingCoverage(currentStubs)).toEqual([]);
    expect(currentStubs.length).toBe(CHANGED_COMPONENT_PATHS.length);
    for (const stub of currentStubs) {
      expect(countFindingMarkers(stub.source), stub.path).toBe(0);
    }
  });

  it('fails when a violating component is missing its finding', () => {
    const issues = validateFindingCoverage([
      {
        path: fooPath,
        source: 'export const Foo = () => null;\n',
        violations: ['fixed-pixel-width'],
      },
    ]);

    expect(issues).toEqual([
      {
        path: fooPath,
        reason: 'missing-finding',
        message: expect.stringContaining(fooPath),
      },
    ]);
  });

  it('fails when a violating component has more than one finding', () => {
    const issues = validateFindingCoverage([
      { path: fooPath, source: `${finding}\r\n${finding}\r\n`, violations: ['fixed-pixel-width'] },
    ]);

    expect(issues).toEqual([
      {
        path: fooPath,
        reason: 'multiple-findings',
        message: expect.stringContaining('found 2'),
      },
    ]);
  });

  it('accepts one finding per violating component and none for compliant components', () => {
    expect(
      validateFindingCoverage([
        { path: fooPath, source: finding, violations: ['fixed-pixel-width'] },
        {
          path: 'apps/admin/src/components/Bar.tsx',
          source: 'export const Bar = () => null;\n',
          violations: [],
        },
      ])
    ).toEqual([]);
  });

  it('fails when a compliant component has a finding', () => {
    const issues = validateFindingCoverage([{ path: fooPath, source: finding, violations: [] }]);

    expect(issues).toEqual([
      {
        path: fooPath,
        reason: 'unexpected-finding',
        message: expect.stringContaining(fooPath),
      },
    ]);
  });
});
