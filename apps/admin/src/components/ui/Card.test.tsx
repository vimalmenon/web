import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Card as StubCard } from './Card';
import { Card } from './index';
import { Card as uiCard } from './index';

afterEach(cleanup);

const cardClasses = [
  'rounded-card',
  'border',
  'border-border',
  'bg-surface',
  'p-4',
  'focus-visible:outline-2',
  'focus-visible:outline-offset-2',
  'focus-visible:outline-primary',
];

describe('Card semantic container and barrel export', () => {
  it('re-exports the shared Card from the stub module', () => {
    expect(StubCard).toBe(Card);
  });

  it('forwards children inside a section container and is exported from the ui barrel', () => {
    render(
      <Card>
        <span>Forwarded child</span>
      </Card>
    );

    const child = screen.getByText('Forwarded child');
    expect(child.closest('section')).toBeTruthy();
    expect(child.parentElement?.tagName).toBe('SECTION');
    expect(Card).toBe(uiCard);
  });
});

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

  it('forwards aria-live, aria-atomic, aria-busy and aria-describedby attributes', () => {
    render(
      <Card
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
        aria-busy="false"
        aria-describedby="error-detail"
      >
        <span id="error-detail">Error details</span>
      </Card>
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveAttribute('aria-live', 'assertive');
    expect(alert).toHaveAttribute('aria-atomic', 'true');
    expect(alert).toHaveAttribute('aria-busy', 'false');
    expect(alert).toHaveAttribute('aria-describedby', 'error-detail');
  });
});
