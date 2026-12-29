/// <reference types="node" />

/**
 * Global setup that forwards scoped coverage include patterns (from CLI argv)
 * to vitest.setup.ts via environment, since setupFiles run in worker processes
 * where process.argv only contains the worker entrypoint.
 */
export function extractCoverageIncludePatterns(argv: string[]): string[] {
  const patterns: string[] = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg.startsWith('--coverage.include=')) {
      const value = arg.slice('--coverage.include='.length);
      if (value) patterns.push(value);
    } else if (arg === '--coverage.include' && argv[i + 1] && !argv[i + 1].startsWith('-')) {
      patterns.push(argv[i + 1]);
      i += 1;
    }
  }
  return patterns;
}

export default function () {
  const patterns = extractCoverageIncludePatterns(process.argv);
  if (patterns.length > 0) {
    process.env.VITEST_SCOPED_COVERAGE_INCLUDE = JSON.stringify(patterns);
  } else {
    delete process.env.VITEST_SCOPED_COVERAGE_INCLUDE;
  }

  return () => {
    delete process.env.VITEST_SCOPED_COVERAGE_INCLUDE;
  };
}
