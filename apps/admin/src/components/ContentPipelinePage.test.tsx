import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ContentPipelinePage from './ContentPipelinePage';
import {
  advanceItem,
  backItem,
  createIdea,
  deleteItem,
  enhanceItem,
  listItems,
  patchItem,
  reviseItem,
  suggestContentTopics,
  type ContentItem,
} from '../lib/helios';

vi.mock('../lib/helios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/helios')>();
  return {
    ...actual,
    listItems: vi.fn(),
    createIdea: vi.fn(),
    suggestContentTopics: vi.fn(),
    deleteItem: vi.fn(),
    advanceItem: vi.fn(),
    backItem: vi.fn(),
    patchItem: vi.fn(),
    reviseItem: vi.fn(),
    enhanceItem: vi.fn(),
  };
});

vi.mock('./WorkflowStepsPanel', () => ({
  default: () => <div data-testid="workflow-steps">steps</div>,
}));

afterEach(cleanup);

function item(overrides: Partial<ContentItem> = {}): ContentItem {
  return {
    id: 'item-1',
    kind: 'blog',
    phase: 'revise',
    topic: 'Kubernetes homelab',
    angle: 'cost comparison',
    audience: 'developers',
    tone: 'friendly',
    length: '1000',
    brief: { key_facts: 'facts', angle: 'brief angle', unique: 'unique thing' },
    outline: [{ title: 'Intro', summary: '', focus_points: [], weight: 1 }],
    draft: 'Hello draft',
    metadata: {
      title: 'Meta title',
      titles: ['Alt title'],
      description: 'Meta description',
      tags: ['k8s'],
      slug: 'k8s-homelab',
      chapters: [{ time: '00:00', title: 'Intro' }],
    },
    sources: [{ title: 'Source one', url: 'https://example.com', content: '' }],
    error: null,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(listItems).mockResolvedValue([]);
  vi.mocked(createIdea).mockResolvedValue(item());
  vi.mocked(advanceItem).mockResolvedValue(item({ phase: 'ready' }));
  vi.mocked(backItem).mockResolvedValue(item({ phase: 'draft' }));
  vi.mocked(patchItem).mockResolvedValue(item());
  vi.mocked(reviseItem).mockResolvedValue(item());
  vi.mocked(enhanceItem).mockResolvedValue(item());
  vi.mocked(deleteItem).mockResolvedValue(undefined);
  vi.mocked(suggestContentTopics).mockResolvedValue(['Suggested topic']);
  Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
});

function renderPage(overrides: Partial<React.ComponentProps<typeof ContentPipelinePage>> = {}) {
  return render(
    <ContentPipelinePage
      flow="blog"
      noun="blog post"
      draftLabel="Post"
      defaultLength="800-1200 words"
      anglePlaceholder="Scope (optional)"
      {...overrides}
    />
  );
}

describe('ContentPipelinePage', () => {
  it('renders empty state and header', async () => {
    renderPage();
    expect(screen.getByText('Blog Writer')).toBeTruthy();
    await waitFor(() =>
      expect(screen.getByText('No blog posts yet. Start one above.')).toBeTruthy()
    );
    expect(screen.getByText('0 of 0')).toBeTruthy();
  });

  it('creates an idea with topic, angle, audience and tone', async () => {
    renderPage();
    await waitFor(() =>
      expect(screen.getByText('No blog posts yet. Start one above.')).toBeTruthy()
    );
    fireEvent.change(screen.getByLabelText('Topic'), { target: { value: 'My topic' } });
    fireEvent.change(screen.getByLabelText('Angle'), { target: { value: 'My angle' } });
    fireEvent.click(screen.getByRole('button', { name: /Create idea/i }));
    await waitFor(() =>
      expect(createIdea).toHaveBeenCalledWith('blog', 'My topic', {
        angle: 'My angle',
        audience: 'general',
        tone: 'professional',
      })
    );
    await waitFor(() => expect(listItems).toHaveBeenCalledTimes(2));
  });

  it('suggests topics and fills topic on selection', async () => {
    renderPage();
    await waitFor(() =>
      expect(screen.getByText('No blog posts yet. Start one above.')).toBeTruthy()
    );
    fireEvent.click(screen.getByRole('button', { name: /Suggest/i }));
    await waitFor(() => expect(suggestContentTopics).toHaveBeenCalledWith('blog'));
    const suggested = await screen.findByRole('button', { name: 'Suggested topic' });
    fireEvent.click(suggested);
    expect((screen.getByLabelText('Topic') as HTMLInputElement).value).toBe('Suggested topic');
  });

  it('shows error when list fails', async () => {
    vi.mocked(listItems).mockRejectedValueOnce(new Error('boom'));
    renderPage();
    await waitFor(() =>
      expect(screen.getByText('Could not reach the content backend.')).toBeTruthy()
    );
  });

  it('renders item details and metadata', async () => {
    vi.mocked(listItems).mockResolvedValue([item()]);
    renderPage();
    await waitFor(() => expect(screen.getByText('Kubernetes homelab')).toBeTruthy());
    expect(screen.getByText('Angle: cost comparison')).toBeTruthy();
    expect(screen.getByText('Research brief')).toBeTruthy();
    expect(screen.getAllByText('Outline').length).toBeGreaterThan(0);
    expect(screen.getByText('Metadata')).toBeTruthy();
    expect(screen.getByText('Meta title')).toBeTruthy();
    expect(screen.getByText('Meta description')).toBeTruthy();
    expect(screen.getByText('/k8s-homelab')).toBeTruthy();
    expect(screen.getByText('Source one')).toBeTruthy();
    expect(screen.getByText('1 of 1')).toBeTruthy();
  });

  it('advances the item to the next phase', async () => {
    vi.mocked(listItems).mockResolvedValue([item()]);
    renderPage();
    await waitFor(() => expect(screen.getByText('Kubernetes homelab')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Advance to next phase' }));
    await waitFor(() => expect(advanceItem).toHaveBeenCalledWith('blog', 'item-1'));
  });

  it('goes back, saves, revises and enhances', async () => {
    vi.mocked(listItems).mockResolvedValue([item()]);
    renderPage();
    await waitFor(() => expect(screen.getByText('Kubernetes homelab')).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: 'Back a phase' }));
    await waitFor(() => expect(backItem).toHaveBeenCalledWith('blog', 'item-1', 'draft'));

    fireEvent.change(screen.getByLabelText('Post'), { target: { value: 'Updated draft' } });
    fireEvent.click(screen.getByRole('button', { name: /Save edits/i }));
    await waitFor(() =>
      expect(patchItem).toHaveBeenCalledWith('blog', 'item-1', { draft: 'Updated draft' })
    );

    fireEvent.change(screen.getByLabelText('Change scope'), { target: { value: 'narrow' } });
    fireEvent.click(screen.getByRole('button', { name: /Free/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Revise' }));
    await waitFor(() =>
      expect(reviseItem).toHaveBeenCalledWith('blog', 'item-1', 'narrow', ['Intro'])
    );

    fireEvent.change(screen.getByLabelText('Enhance instructions'), {
      target: { value: 'punchier' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enhance' }));
    await waitFor(() => expect(enhanceItem).toHaveBeenCalledWith('blog', 'item-1', 'punchier'));
  });

  it('copies draft and dumps item', async () => {
    vi.mocked(listItems).mockResolvedValue([item()]);
    renderPage();
    await waitFor(() => expect(screen.getByText('Kubernetes homelab')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /Copy/i }));
    await waitFor(() => expect(navigator.clipboard.writeText).toHaveBeenCalledWith('Hello draft'));
    expect(await screen.findByText('Copied')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Dump/i }));
    await waitFor(() => expect(deleteItem).toHaveBeenCalledWith('blog', 'item-1'));
    await waitFor(() => expect(screen.queryByText('Kubernetes homelab')).toBeNull());
  });

  it('shows script workflow steps panel for script flow', async () => {
    vi.mocked(listItems).mockResolvedValue([]);
    renderPage({ flow: 'script', noun: 'video script', draftLabel: 'Script' });
    expect(screen.getByText('YouTube Script')).toBeTruthy();
    expect(screen.getByTestId('workflow-steps')).toBeTruthy();
  });
});
