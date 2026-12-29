/// <reference types="node" />
// Loads the shared responsive/a11y test helpers for every admin test file.
import './src/test/responsiveA11y';
import { globSync } from 'node:fs';

// Fail loudly when the scoped coverage include set resolves to zero files.
const rawCoverageInclude = process.env.VITEST_SCOPED_COVERAGE_INCLUDE;
if (rawCoverageInclude) {
  let coverageIncludes: string[] = [];
  try {
    const parsed: unknown = JSON.parse(rawCoverageInclude);
    if (Array.isArray(parsed)) {
      coverageIncludes = parsed.filter((entry): entry is string => typeof entry === 'string');
    }
  } catch {
    coverageIncludes = [];
  }

  if (coverageIncludes.length > 0) {
    const matchedFiles = coverageIncludes.flatMap((pattern) =>
      globSync(pattern, { cwd: process.cwd() })
    );
    if (matchedFiles.length === 0) {
      throw new Error(
        `Scoped coverage include set resolved to zero files. Patterns: ${coverageIncludes.join(', ')}`
      );
    }
  }
}

if (typeof Element !== 'undefined') {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.setPointerCapture ??= () => {};
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};

  globalThis.ResizeObserver ??= class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
