import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listCodeAnalyses, listCodeSuggestions, getWikiArticle } from '../lib/helios';
import CodeAnalystPage from './CodeAnalystPage';

vi.mock('../lib/helios', () => ({
  acceptCodeSuggestion: vi.fn(),
  analyzeCode: vi.fn(),
  dismissCodeSuggestion: vi.fn(),
  getWikiArticle: vi.fn(),
  listCodeAnalyses: vi.fn(),
  listCodeSuggestions: vi.fn(),
  suggestCodeStories: vi.fn(),
}));

describe('CodeAnalystPage', () => {
  beforeEach(() => {
    vi.mocked(listCodeAnalyses).mockResolvedValue([]);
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

  afterEach(cleanup);

  it('renders the CI/CD best practices card', async () => {
    render(<CodeAnalystPage />);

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

    await waitFor(() => {
      expect(screen.getByText('Code standards')).toBeTruthy();
      expect(screen.getByText('Suggested stories')).toBeTruthy();
    });
  });
});
