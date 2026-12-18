export const UI_QUALITY_GATE_FINDING_MARKER = 'TODO(ui-quality-gate,';

export interface ComponentStub {
  /** Repo-relative component path, used in error messages. */
  path: string;
  /** File contents (or any text) that may contain finding marker lines. */
  source: string;
  /** Detected UI quality gate violations for this component. */
  violations: readonly string[];
}

export interface FindingCoverageIssue {
  path: string;
  reason: 'missing-finding' | 'multiple-findings' | 'unexpected-finding';
  message: string;
}

export function countFindingMarkers(source: string): number {
  const lines = source.split(/\r?\n/);
  return lines.filter((line) => line.includes(UI_QUALITY_GATE_FINDING_MARKER)).length;
}

export function validateFindingCoverage(stubs: readonly ComponentStub[]): FindingCoverageIssue[] {
  const issues: FindingCoverageIssue[] = [];
  for (const { path, source, violations } of stubs) {
    const findingCount = countFindingMarkers(source);
    const violating = violations.length > 0;
    if (violating && findingCount === 0) {
      issues.push({
        path,
        reason: 'missing-finding',
        message: `${path}: violating component is missing its finding`,
      });
    } else if (violating && findingCount > 1) {
      issues.push({
        path,
        reason: 'multiple-findings',
        message: `${path}: violating component must have exactly one finding (found ${findingCount})`,
      });
    } else if (!violating && findingCount > 0) {
      issues.push({
        path,
        reason: 'unexpected-finding',
        message: `${path}: compliant component must not have a finding (found ${findingCount})`,
      });
    }
  }
  return issues;
}
