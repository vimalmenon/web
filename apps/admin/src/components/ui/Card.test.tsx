import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Card } from './index';

afterEach(cleanup);

const cardClasses = ['rounded-card', 'border', 'border-border', 'bg-surface', 'p-4'];

describe('Card', () => {
  it('renders a semantic section by default and preserves layout classes', () => {
    render(<Card>Content</Card>);

    const card = screen.getByText('Content');
    expect(card.tagName).toBe('SECTION');
    expect([...card.classList]).toEqual(cardClasses);
  });

  it('supports article and li elements and optional aria-labelledby', () => {
    render(
      <>
        <Card as="article" aria-labelledby="card-title">
          <h2 id="card-title">Card title</h2>
        </Card>
        <ul>
          <Card as="li">List item</Card>
        </ul>
      </>
    );

    const article = screen.getByRole('article', { name: 'Card title' });
    expect(article.tagName).toBe('ARTICLE');
    expect(article.getAttribute('aria-labelledby')).toBe('card-title');
    expect([...article.classList]).toEqual(cardClasses);
    expect(screen.getByRole('listitem').tagName).toBe('LI');
  });

  it('omits aria-labelledby when not provided', () => {
    render(<Card>Content</Card>);

    expect(screen.getByText('Content').hasAttribute('aria-labelledby')).toBe(false);
  });
});
