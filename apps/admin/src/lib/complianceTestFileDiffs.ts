/**
 * Pure reconciliation of named compliance test files against baseline entries.
 *
 * No filesystem access or side effects: callers pass both lists explicitly so
 * the comparison is deterministic and easy to reuse in tests and tooling.
 */
export interface NamedFileStatus {
  file: string;
  present: boolean;
  status: 'present' | 'missing';
}

export interface BaselineDiff {
  files: NamedFileStatus[];
  missing: string[];
}

/** Compare named files against baseline entries without mutating either input. */
export function diffNamedFilesAgainstBaseline(
  namedFiles: readonly string[],
  baselineEntries: readonly string[]
): BaselineDiff {
  const baseline = new Set(baselineEntries);
  const files: NamedFileStatus[] = namedFiles.map((file) => {
    const present = baseline.has(file);
    return { file, present, status: present ? 'present' : 'missing' };
  });
  const missing: string[] = [];
  const seenMissing = new Set<string>();
  for (const entry of files) {
    if (!entry.present && !seenMissing.has(entry.file)) {
      seenMissing.add(entry.file);
      missing.push(entry.file);
    }
  }
  return { files, missing };
}

export const diffComplianceTestFilesAgainstBaseline = diffNamedFilesAgainstBaseline;
