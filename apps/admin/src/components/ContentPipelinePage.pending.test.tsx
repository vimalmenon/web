import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ContentPipelinePage from './ContentPipelinePage';
import { listItems } from '../lib/helios';

vi.mock('../lib/helios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/helios')>();
  return { ...actual, listItems: vi.fn(() => new Promise<never>(() => {})) };
});

describe('ContentPipelinePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  afterEach(cleanup);

  it('shows the shared loading skeleton while the blog list is pending', async () => {
    render(
      <ContentPipelinePage
        flow="blog"
        noun="blog post"
        draftLabel="Post"
        defaultLength="800-1200 words"
        anglePlaceholder="Scope (optional)"
      />
    );

    expect(listItems).toHaveBeenCalledWith('blog');
    const status = await screen.findByRole('status', { name: 'Loading' });
    expect(status.isConnected).toBe(true);
    expect(status.getAttribute('aria-busy')).toBe('true');
    expect(screen.getByText('Loading')).toBeTruthy();
    expect(screen.queryByText('No blog posts yet. Start one above.')).toBeNull();
    expect(screen.queryByRole('listitem')).toBeNull();
  });
});
