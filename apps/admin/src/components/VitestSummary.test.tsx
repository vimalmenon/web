import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { VitestSummary, type VitestSummaryData } from './VitestSummary';

afterEach(cleanup);

const passingSummary: VitestSummaryData = {
  passed: true,
  exitStatus: 0,
  suites: [
    {
      file: 'complianceReuseGaps.test.ts',
      status: 'passed',
      tests: '6 passed | 1 skipped',
    },
    {
      file: 'complianceStates.test.tsx',
      status: 'passed',
    },
  ],
};

const failingSummary: VitestSummaryData = {
  passed: false,
  exitStatus: 1,
  suites: [
    {
      file: 'complianceBadge.test.tsx',
      status: 'failed',
      tests: '17 passed | 1 failed',
      error: 'AssertionError: expected false to be true',
      followUpStory: 'COM-1099',
    },
    {
      file: 'complianceReuse.test.ts',
      status: 'passed',
    },
  ],
};

describe('VitestSummary', () => {
  it('renders the overall pass line, exit status, and per-file result rows', () => {
    render(<VitestSummary summary={passingSummary} />);

    expect(screen.getByText('Consolidated vitest summary')).toBeTruthy();
    expect(screen.getByText('Overall: PASS')).toBeTruthy();
    expect(screen.getByText('Exit status: 0')).toBeTruthy();
    expect(screen.getByText('complianceReuseGaps.test.ts')).toBeTruthy();
    expect(screen.getByText('(6 passed | 1 skipped)')).toBeTruthy();
    expect(screen.getByText('complianceStates.test.tsx')).toBeTruthy();

    const rows = screen.getAllByRole('row');
    expect(rows).toHaveLength(3); // header + 2 per-file rows
    expect(within(rows[1]).getByText('Passed')).toBeTruthy();
    expect(within(rows[2]).getByText('Passed')).toBeTruthy();
  });

  it('renders a failing suite as failure with error text and follow-up story reference', () => {
    render(<VitestSummary summary={failingSummary} />);

    expect(screen.getByText('Overall: FAIL')).toBeTruthy();
    expect(screen.getByText('Exit status: 1')).toBeTruthy();

    const rows = screen.getAllByRole('row');
    expect(rows).toHaveLength(3);

    const failedRow = rows[1];
    expect(within(failedRow).getByText('complianceBadge.test.tsx')).toBeTruthy();
    expect(within(failedRow).getByText('Failed')).toBeTruthy();
    expect(within(failedRow).getByText('AssertionError: expected false to be true')).toBeTruthy();
    expect(within(failedRow).getByText('Follow-up: COM-1099')).toBeTruthy();

    const passedRow = rows[2];
    expect(within(passedRow).getByText('Passed')).toBeTruthy();
    expect(within(passedRow).queryByText('Failed')).toBeNull();
  });

  it('uses a fallback follow-up label when a failed suite has no story and no error', () => {
    render(
      <VitestSummary
        summary={{
          passed: false,
          exitStatus: 2,
          suites: [{ file: 'broken.test.ts', status: 'failed' }],
        }}
      />
    );

    expect(screen.getByText('Follow-up: not assigned')).toBeTruthy();
    expect(screen.getByText('Failed')).toBeTruthy();
  });

  it('renders an empty state when no suites are recorded', () => {
    render(<VitestSummary summary={{ passed: true, exitStatus: 0, suites: [] }} />);

    expect(screen.getByText('No vitest suites recorded in the summary.')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
  });
});
