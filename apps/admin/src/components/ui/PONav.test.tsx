import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { PONav } from './PONav';

describe('PONav', () => {
  it('renders all product owner page links', () => {
    render(
      <MemoryRouter initialEntries={['/product-owner/overview']}>
        <PONav />
      </MemoryRouter>
    );

    for (const name of [
      'Overview',
      'Create Story',
      'Backlog',
      'Readiness',
      'Focus',
      'Roadmap',
      'Traceability',
    ]) {
      expect(screen.getByRole('link', { name: new RegExp(name) })).toBeTruthy();
    }

    expect(screen.getByRole('navigation', { name: 'Product owner pages' })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Overview/ }).getAttribute('aria-current')).toBe(
      'page'
    );
  });
});
