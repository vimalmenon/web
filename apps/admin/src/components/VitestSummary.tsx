import { Badge, EmptyNote } from './ui';

export type VitestSuiteStatus = 'passed' | 'failed';

export interface VitestSummarySuite {
  file: string;
  status: VitestSuiteStatus;
  tests?: string;
  error?: string;
  followUpStory?: string;
}

export interface VitestSummaryData {
  passed: boolean;
  exitStatus: number;
  suites: VitestSummarySuite[];
}

/**
 * Consolidated vitest summary evidence artifact (COM-980).
 *
 * Shows the overall pass/fail line with exit status and one row per test file.
 * Failing suites are rendered as failures with their error text verbatim and
 * their follow-up story reference.
 */
export function VitestSummary({ summary }: { summary: VitestSummaryData }) {
  const overall = summary.passed ? 'PASS' : 'FAIL';
  const failedSuites = summary.suites.filter((suite) => suite.status === 'failed');

  return (
    <section className="mt-4 min-w-0" aria-labelledby="vitest-summary-heading">
      <h3 id="vitest-summary-heading" className="break-words text-sm font-semibold">
        Consolidated vitest summary
      </h3>
      <p className="mt-1 break-words text-sm">
        <span className="font-medium">Overall: {overall}</span>
        {' — '}
        <span>Exit status: {summary.exitStatus}</span>
      </p>

      {summary.suites.length === 0 ? (
        <div className="mt-2">
          <EmptyNote>No vitest suites recorded in the summary.</EmptyNote>
        </div>
      ) : (
        <div className="mt-2 overflow-x-auto">
          <table className="w-full break-words text-left text-sm">
            <caption className="sr-only">Per-file vitest results</caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="pb-2 pr-3">
                  File
                </th>
                <th scope="col" className="pb-2">
                  Result
                </th>
              </tr>
            </thead>
            <tbody>
              {summary.suites.map((suite) => (
                <tr key={suite.file} className="border-t border-border">
                  <th scope="row" className="break-words pt-2 pr-3 font-medium">
                    {suite.file}
                    {suite.tests && (
                      <span className="ml-1 break-words text-xs font-normal text-muted">
                        ({suite.tests})
                      </span>
                    )}
                  </th>
                  <td className="pt-2">
                    <Badge tone={suite.status === 'passed' ? 'success' : 'danger'} wrap>
                      {suite.status === 'passed' ? 'Passed' : 'Failed'}
                    </Badge>
                    {suite.status === 'failed' && (
                      <div className="mt-1 break-words text-xs">
                        {suite.error && <p className="break-words text-danger">{suite.error}</p>}
                        <p className="break-words">
                          Follow-up: {suite.followUpStory ?? 'not assigned'}
                        </p>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {failedSuites.length > 0 && (
        <div className="mt-3 min-w-0">
          <h4 id="vitest-summary-failures-heading" className="break-words text-sm font-medium">
            Failure list
          </h4>
          <ul aria-labelledby="vitest-summary-failures-heading" className="mt-1 space-y-1 text-sm">
            {failedSuites.map((suite) => (
              <li key={suite.file} className="break-words">
                {suite.file}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export default VitestSummary;
