import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ACTIVE_PROFILE_STORAGE_KEY, storeProfile } from '../lib/activeProfile';
import {
  approveCodeFinding,
  dismissCodeFinding,
  getCodeCoverage,
  getWikiArticle,
  listCodeAnalyses,
  listCodeFindings,
  listCodeMarkers,
  listCodeSweepRuns,
  listCodeSuggestions,
} from '../lib/helios';
import type { CodeFinding } from '../lib/helios';
import CodeAnalystPage from './CodeAnalystPage';

vi.mock('../lib/helios', () => ({
  acceptCodeSuggestion: vi.fn(),
  analyzeCode: vi.fn(),
  approveCodeFinding: vi.fn(),
  dismissCodeFinding: vi.fn(),
  dismissCodeSuggestion: vi.fn(),
  getCodeCoverage: vi.fn(),
  getWikiArticle: vi.fn(),
  listCodeAnalyses: vi.fn(),
  listCodeFindings: vi.fn(),
  listCodeMarkers: vi.fn(),
  listCodeSweepRuns: vi.fn(),
  listCodeSuggestions: vi.fn(),
  suggestCodeStories: vi.fn(),
}));

describe('CodeAnalystPage', () => {
  beforeEach(() => {
    vi.mocked(listCodeAnalyses).mockResolvedValue([]);
    vi.mocked(listCodeMarkers).mockResolvedValue({ items: [], suppressions: [], count: 0 });
    vi.mocked(listCodeSuggestions).mockResolvedValue([]);
    vi.mocked(getCodeCoverage).mockResolvedValue({
      total_units: 100,
      analysed: 5,
      stale: 12,
      unknown: 3,
      pct_analysed: 5,
      pct_stale: 12,
      pct_unknown: 3,
      last_sweep_at: '2026-12-23T04:00:00Z',
    });
    vi.mocked(listCodeSweepRuns).mockResolvedValue([
      {
        id: 'sweep-1',
        started_at: '2026-12-23T04:00:00Z',
        status: 'completed',
        next_run_at: '2026-12-23T05:00:00Z',
      },
    ]);
    vi.mocked(listCodeFindings).mockResolvedValue([]);
    vi.mocked(getWikiArticle).mockResolvedValue({
      id: 'ci-cd-practices',
      title: 'CI/CD Best Practices',
      content: [
        '# CI/CD Best Practices',
        '',
        '## Continuous Integration',
        '',
        '- lint + typecheck + tests + build all green before merge',
        '- pytest gate on every micro-army build-<svc>.yml',
        '',
        '## Continuous Delivery',
        '',
        '- GitOps only — never edit the cluster directly',
        '- >=70% test coverage on changed files (owner rule)',
      ].join('\n'),
      tags: [],
    });
  });

  afterEach(() => {
    cleanup();
    localStorage.removeItem(ACTIVE_PROFILE_STORAGE_KEY);
  });

  it('requests analyses and suggestions for the active profile and identifies all-profile totals', async () => {
    storeProfile('vimalmenon');
    render(<CodeAnalystPage />);

    await screen.findByText('Analysed');
    expect(screen.getByText('Showing Vimal Menon')).toBeTruthy();
    expect(screen.getByText(/All-profile totals/)).toBeTruthy();
    expect(listCodeAnalyses).toHaveBeenCalledWith('vimalmenon');
    expect(listCodeSuggestions).toHaveBeenCalledWith('vimalmenon');
  });

  it('renders the CI/CD best practices card', async () => {
    render(<CodeAnalystPage />);

    expect(screen.getByRole('heading', { name: 'Code Analyst (Apollo)' })).toBeTruthy();
    fireEvent.click(await screen.findByRole('tab', { name: 'Guidance' }));
    await screen.findByText('CI/CD best practices');
    expect(screen.getByText('Continuous Integration')).toBeTruthy();
    expect(screen.getByText('Continuous Delivery')).toBeTruthy();
    expect(screen.getByText('GitOps only — never edit the cluster directly')).toBeTruthy();
    expect(
      screen.getByText('lint + typecheck + tests + build all green before merge')
    ).toBeTruthy();
  });

  it('renders the code standards and suggested stories sections', async () => {
    render(<CodeAnalystPage />);

    fireEvent.click(await screen.findByRole('tab', { name: 'Standards' }));
    expect(await screen.findByText('Code standards')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Stories' }));
    expect(await screen.findByText('Suggested stories')).toBeTruthy();
  });

  it('shows a compact preview of detected code standards', async () => {
    vi.mocked(listCodeAnalyses).mockResolvedValue(
      [
        'standard one',
        'standard two',
        'standard three',
        'standard four',
        'standard five',
        'standard six',
        'standard seven',
      ].map((standard) => ({
        identifier: standard,
        title: standard,
        affected_files: [],
        risk: 'low',
        effort: 'low',
        notes: '',
        code_inspected: true,
        standards: [standard],
      }))
    );

    render(<CodeAnalystPage />);

    fireEvent.click(await screen.findByRole('tab', { name: 'Standards' }));
    await screen.findByText('Detected in analyses');
    const detectedSection = screen.getByText('Detected in analyses').closest('.border-t');
    expect(detectedSection).not.toBeNull();
    const detected = within(detectedSection as HTMLElement);
    expect(detected.getByText('standard one')).toBeTruthy();
    expect(detected.queryByText('standard seven')).toBeNull();
    fireEvent.click(detected.getByRole('button', { name: 'Show all 7' }));
    expect(detected.getByText('standard seven')).toBeTruthy();
    expect(detected.getByRole('button', { name: 'Show less' })).toBeTruthy();
  });

  it('renders code markers on the Standards tab', async () => {
    vi.mocked(listCodeMarkers).mockResolvedValue({
      items: [
        {
          repo: 'micro-army',
          file: 'services/hestia/src/x.py',
          line: 12,
          marker: 'TODO',
          text: '# TODO: finish this',
        },
      ],
      suppressions: [],
      count: 1,
    });

    render(<CodeAnalystPage />);

    fireEvent.click(await screen.findByRole('tab', { name: 'Standards' }));
    expect(await screen.findByText('Code markers & suppressions')).toBeTruthy();
    expect(screen.getAllByText('micro-army').length).toBeGreaterThan(0);
    expect(screen.getAllByText('TODO').length).toBeGreaterThan(0);
  });

  const finding = (overrides: Partial<CodeFinding> = {}): CodeFinding => ({
    id: 'cf-111111111111',
    fingerprint: 'fp-1',
    rule_id: 'missing-pytest-gate',
    category: 'missing-test',
    severity: 'high',
    repo: 'micro-army',
    unit_id: 'micro-army:services/hestia/src/example.py',
    file: 'services/hestia/src/example.py',
    line: 42,
    title: 'Missing pytest gate for new helper',
    evidence: 'New helper has no targeted pytest coverage.',
    what_to_fix: 'Add a focused pytest test for the helper.',
    suggested_ticket_title: 'Add pytest coverage for the helper',
    suggested_ticket_description: 'Cover the helper with targeted tests.',
    status: 'pending',
    created_identifier: null,
    dismiss_reason: '',
    sweep_run_id: 'sweep-1',
    first_seen_at: '2026-12-23T04:00:00Z',
    last_seen_at: '2026-12-23T04:00:00Z',
    seen_count: 1,
    created_at: '2026-12-23T04:00:00Z',
    updated_at: '2026-12-23T04:00:00Z',
    ...overrides,
  });

  it('renders the coverage progress panel with a denominator, stale/unknown counts and sweep times', async () => {
    render(<CodeAnalystPage />);

    const progress = await screen.findByRole('progressbar', { name: 'Code coverage' });
    expect(progress.getAttribute('aria-valuenow')).toBe('5');
    expect(progress.getAttribute('aria-valuemin')).toBe('0');
    expect(progress.getAttribute('aria-valuemax')).toBe('100');
    expect(progress.getAttribute('aria-valuetext')).toContain(
      '5% of 100 units analysed · 12 stale · 3 unknown'
    );
    expect(screen.getByText('5% of 100 units analysed · 12 stale · 3 unknown')).toBeTruthy();
    expect(screen.getByText(/Last sweep:/)).toBeTruthy();
    expect(screen.getByText(/Next run:/)).toBeTruthy();
  });

  it('shows the findings approval queue, approves a finding and shows the created identifier', async () => {
    const item = finding();
    vi.mocked(listCodeFindings).mockResolvedValue([item]);
    vi.mocked(approveCodeFinding).mockResolvedValue({
      ...item,
      status: 'approved',
      created_identifier: 'COM-777',
      identifier: 'COM-777',
    });

    render(<CodeAnalystPage />);

    fireEvent.click(await screen.findByRole('tab', { name: 'Findings' }));
    expect(await screen.findByText('Findings approval queue')).toBeTruthy();
    expect(await screen.findByText('Missing pytest gate for new helper')).toBeTruthy();
    expect(screen.getAllByText('missing-pytest-gate').length).toBeGreaterThan(0);
    expect(screen.getByText('micro-army:services/hestia/src/example.py:42')).toBeTruthy();
    expect(screen.getByText(/New helper has no targeted pytest coverage/)).toBeTruthy();
    expect(screen.getByText(/Add pytest coverage for the helper/)).toBeTruthy();
    expect(listCodeFindings).toHaveBeenCalledWith({ status: 'pending' });

    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    expect(await screen.findByText('Created COM-777')).toBeTruthy();
    expect(approveCodeFinding).toHaveBeenCalledWith('cf-111111111111');
  });

  it('requires confirmation and a reason before dismissing a finding', async () => {
    const item = finding();
    vi.mocked(listCodeFindings).mockResolvedValue([item]);
    vi.mocked(dismissCodeFinding).mockResolvedValue({
      ...item,
      status: 'dismissed',
      dismiss_reason: 'not needed',
    });

    render(<CodeAnalystPage />);
    fireEvent.click(await screen.findByRole('tab', { name: 'Findings' }));
    await screen.findByText('Missing pytest gate for new helper');
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    const reason = await screen.findByLabelText('Dismiss reason');
    fireEvent.change(reason, { target: { value: 'not needed' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm dismiss' }));

    expect(await screen.findByText('Dismissed: not needed')).toBeTruthy();
    expect(dismissCodeFinding).toHaveBeenCalledWith('cf-111111111111', 'not needed');
  });

  it('filters findings by repo, severity and category via Tabs', async () => {
    vi.mocked(listCodeFindings).mockResolvedValue([
      finding(),
      finding({
        id: 'cf-222222222222',
        rule_id: 'dead-export',
        category: 'dead-code',
        severity: 'low',
        repo: 'web',
        title: 'Dead export in admin helper',
      }),
    ]);

    render(<CodeAnalystPage />);
    fireEvent.click(await screen.findByRole('tab', { name: 'Findings' }));
    expect(await screen.findByText('Missing pytest gate for new helper')).toBeTruthy();
    expect(screen.getByText('Dead export in admin helper')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'web' }));
    expect(screen.getByText('Dead export in admin helper')).toBeTruthy();
    expect(screen.queryByText('Missing pytest gate for new helper')).toBeNull();

    fireEvent.click(screen.getByRole('tab', { name: 'high' }));
    expect(screen.getByText('No findings match these filters.')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'All repos' }));
    fireEvent.click(screen.getByRole('tab', { name: 'All severities' }));
    fireEvent.click(screen.getByRole('tab', { name: 'missing-test' }));
    expect(screen.getByText('Missing pytest gate for new helper')).toBeTruthy();
    expect(screen.queryByText('Dead export in admin helper')).toBeNull();
  });

  it('shows an empty state when no sweep has run yet', async () => {
    vi.mocked(getCodeCoverage).mockResolvedValue({
      total_units: 0,
      analysed: 0,
      stale: 0,
      unknown: 0,
      pct_analysed: 0,
      last_sweep_at: null,
    });
    vi.mocked(listCodeSweepRuns).mockResolvedValue([]);
    vi.mocked(listCodeFindings).mockResolvedValue([]);

    render(<CodeAnalystPage />);
    expect(await screen.findByText('0% of 0 units analysed · 0 stale · 0 unknown')).toBeTruthy();
    fireEvent.click(await screen.findByRole('tab', { name: 'Findings' }));
    expect(await screen.findByText('No sweep has run yet.')).toBeTruthy();
  });

  it('shows an alert with retry when findings fail to load', async () => {
    vi.mocked(listCodeFindings)
      .mockRejectedValueOnce(new Error('down'))
      .mockResolvedValueOnce([finding()]);

    render(<CodeAnalystPage />);
    fireEvent.click(await screen.findByRole('tab', { name: 'Findings' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not load code findings');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Missing pytest gate for new helper')).toBeTruthy();
  });

  it('pages findings client-side through DataTable', async () => {
    vi.mocked(listCodeFindings).mockResolvedValue(
      Array.from({ length: 12 }, (_, index) =>
        finding({
          id: `cf-${String(index).padStart(12, '0')}`,
          title: `Finding ${index + 1}`,
        })
      )
    );

    render(<CodeAnalystPage />);
    fireEvent.click(await screen.findByRole('tab', { name: 'Findings' }));
    expect(await screen.findByText('Finding 1')).toBeTruthy();
    expect(screen.queryByText('Finding 11')).toBeNull();
    expect(screen.getByText(/12 rows · page 1 of 2/)).toBeTruthy();
  });
});
