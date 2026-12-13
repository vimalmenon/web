import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getWikiArticle,
  listWikiArticles,
  searchWikiArticles,
  updateWikiArticle,
} from '../lib/helios';
import WikiPage from './WikiPage';

vi.mock('../lib/helios', () => ({
  getWikiArticle: vi.fn(),
  listWikiArticles: vi.fn(),
  searchWikiArticles: vi.fn(),
  updateWikiArticle: vi.fn(),
}));

describe('WikiPage', () => {
  beforeEach(() => {
    vi.mocked(listWikiArticles).mockResolvedValue([
      {
        id: 'a1',
        title: 'Article One',
        tags: ['one'],
        author: 'elara',
        updated_at: '2026-01-01',
      },
      {
        id: 'a2',
        title: 'Article Two',
        tags: ['two'],
        author: 'elara',
        updated_at: '2026-01-02',
      },
    ]);
    vi.mocked(getWikiArticle).mockResolvedValue({
      id: 'a1',
      title: 'Article One',
      content: 'Body text',
      tags: ['one'],
    });
    vi.mocked(searchWikiArticles).mockResolvedValue([
      {
        id: 'a1',
        title: 'Article One',
        tags: ['one'],
        author: 'elara',
        updated_at: '2026-01-01',
      },
    ]);
    vi.mocked(updateWikiArticle).mockResolvedValue({
      id: 'a1',
      title: 'Article One',
      content: 'Body text',
      tags: ['one'],
    });
  });

  afterEach(cleanup);

  it('renders the article list', async () => {
    render(<WikiPage />);

    await screen.findByText('Article One');
    expect(screen.getByText('Article Two')).toBeTruthy();
    expect(screen.getByLabelText('Search wiki')).toBeTruthy();
  });

  it('loads detail when an article is selected', async () => {
    render(<WikiPage />);

    fireEvent.click(await screen.findByText('Article One'));
    await waitFor(() => expect(screen.getByText('Body text')).toBeTruthy());
    expect(vi.mocked(getWikiArticle)).toHaveBeenCalledWith('a1');
  });

  it('saves an inline edit', async () => {
    render(<WikiPage />);

    fireEvent.click(await screen.findByText('Article One'));
    await waitFor(() => expect(screen.getByText('Body text')).toBeTruthy());
    fireEvent.click(screen.getByText('Edit'));
    fireEvent.change(screen.getByLabelText('Article title'), {
      target: { value: 'Updated Title' },
    });
    fireEvent.click(screen.getByText('Save'));

    await waitFor(() => expect(vi.mocked(updateWikiArticle)).toHaveBeenCalled());
  });
});
