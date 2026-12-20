import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Badge, Button, Card } from './index';

afterEach(cleanup);

describe('Badge', () => {
  it('renders a non-interactive span with the requested tone and size', () => {
    render(
      <Badge tone="warning" size="md">
        Needs attention
      </Badge>
    );

    const badge = screen.getByText('Needs attention');
    expect(badge.tagName).toBe('SPAN');
    expect(badge.tabIndex).toBe(-1);
    expect([...badge.classList]).toEqual(
      expect.arrayContaining(['text-sm', 'text-warning', 'border-warning'])
    );
  });

  it('can wrap while retaining the default neutral tone and small size', () => {
    render(<Badge wrap>Long status label</Badge>);

    expect([...screen.getByText('Long status label').classList]).toEqual(
      expect.arrayContaining(['max-w-full', 'wrap-anywhere', 'text-[11px]', 'text-muted'])
    );
  });
});

describe('Card', () => {
  it('renders a section with content and default layout classes', () => {
    render(<Card>Card content</Card>);

    const card = screen.getByText('Card content');
    expect(card.tagName).toBe('SECTION');
    expect([...card.classList]).toEqual(
      expect.arrayContaining(['rounded-card', 'border-border', 'bg-surface', 'p-4'])
    );
  });

  it('renders an article named by its heading', () => {
    render(
      <Card as="article" aria-labelledby="card-title">
        <h2 id="card-title">Card title</h2>
      </Card>
    );

    const article = screen.getByRole('article', { name: 'Card title' });
    expect(article.getAttribute('aria-labelledby')).toBe('card-title');
  });

  it('can render a list item or a named region', () => {
    render(
      <>
        <ul>
          <Card as="li">Item</Card>
        </ul>
        <Card role="region" aria-label="Summary">
          Summary content
        </Card>
      </>
    );

    expect(screen.getByRole('listitem').textContent).toBe('Item');
    expect(screen.getByRole('region', { name: 'Summary' }).textContent).toBe('Summary content');
  });
});

describe('Button', () => {
  it('renders a native button with a touch target and responsive width', () => {
    render(<Button onClick={vi.fn()}>Save</Button>);

    const button = screen.getByRole('button', { name: 'Save' });
    expect(button.tagName).toBe('BUTTON');
    expect([...button.classList]).toEqual(
      expect.arrayContaining(['min-h-11', 'w-full', 'sm:w-auto'])
    );
    expect(button.className).toMatch(/(?:^|\s)(min-h-11|min-w-11)(?:\s|$)/);
  });

  it('gives an icon-only button an accessible name, 44px target, and focus ring', () => {
    render(
      <Button iconOnly aria-label="Refresh queue" onClick={vi.fn()}>
        <span aria-hidden="true">R</span>
      </Button>
    );

    const button = screen.getByRole('button', { name: 'Refresh queue' });
    expect(button.getAttribute('aria-label')).toBe('Refresh queue');
    expect(screen.getByText('R').getAttribute('aria-hidden')).toBe('true');
    expect([...button.classList]).toEqual(
      expect.arrayContaining([
        'min-h-11',
        'min-w-11',
        'justify-center',
        'focus-visible:outline-none',
        'focus-visible:ring-2',
        'focus-visible:ring-primary',
        'focus-visible:ring-offset-2',
      ])
    );
  });

  it('renders a link with a touch target when given an href', () => {
    render(<Button href="/stories/backlog">Backlog</Button>);

    const link = screen.getByRole('link', { name: 'Backlog' });
    expect(link.tagName).toBe('A');
    expect(link.getAttribute('href')).toBe('/stories/backlog');
    expect(link.classList.contains('min-h-11')).toBe(true);
  });

  it('activates a focused native button with Enter and Space', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);

    const button = screen.getByRole('button', { name: 'Save' });
    await user.tab();
    expect(document.activeElement).toBe(button);
    await user.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
    await user.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('activates a focused icon-only button with Enter', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button iconOnly aria-label="Refresh queue" onClick={onClick}>
        <span aria-hidden="true">R</span>
      </Button>
    );

    const button = screen.getByRole('button', { name: 'Refresh queue' });
    await user.tab();
    expect(document.activeElement).toBe(button);
    await user.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
