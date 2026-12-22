import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ACTIVE_PROFILE_STORAGE_KEY, storeProfile } from '../lib/activeProfile';
import {
  listCodeAnalyses,
  listCodeMarkers,
  listCodeSuggestions,
  getWikiArticle,
} from '../lib/helios';
import CodeAnalystPage from './CodeAnalystPage';

vi.mock('../lib/helios', () => ({
  acceptCodeSuggestion: vi.fn(),
  analyzeCode: vi.fn(),
  dismissCodeSuggestion: vi.fn(),
  getWikiArticle: vi.fn(),
  listCodeAnalyses: vi.fn(),
  listCodeMarkers: vi.fn(),
  listCodeSuggestions: vi.fn(),
  suggestCodeStories: vi.fn(),
}));

describe('CodeAnalystPage', () => {
  beforeEach(() => {
    vi.mocked(listCodeAnalyses).mockResolvedValue([]);
    vi.mocked(listCodeMarkers).mockResolvedValue({ items: [], suppressions: [], count: 0 });
    vi.mocked(listCodeSuggestions).mockResolvedValue([]);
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
});
