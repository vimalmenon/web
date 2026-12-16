import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { PONav } from './PONav';

const pages = [
  ['/product-owner/overview', 'Overview'],
  ['/product-owner/create', 'Create Story'],
  ['/product-owner/backlog', 'Backlog'],
  ['/product-owner/readiness', 'Readiness'],
  ['/product-owner/coverage', 'Coverage'],
  ['/product-owner/focus', 'Focus'],
  ['/product-owner/roadmap', 'Roadmap'],
  ['/product-owner/traceability', 'Traceability'],
];

function renderNav(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <PONav />
    </MemoryRouter>
  );
  return screen.getByRole('navigation', { name: 'Product owner pages' });
}

afterEach(cleanup);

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
      'Coverage',
      'Focus',
      'Roadmap',
      'Traceability',
    ]) {
      expect(screen.getByRole('link', { name: new RegExp(name) })).toBeTruthy();
    }

    const navigation = screen.getByRole('navigation', { name: 'Product owner pages' });
    expect(navigation).toBeTruthy();
    expect(navigation.className).toContain('w-full');
    expect(navigation.className).toContain('overflow-x-auto');
    expect(navigation.className).toContain('bg-surface');
    expect(screen.getByRole('link', { name: /Overview/ }).getAttribute('aria-current')).toBe(
      'page'
    );
  });

  it.each(pages)('marks %s as the only current page', (path, name) => {
    const navigation = renderNav(path);
    const current = within(navigation).getByRole('link', { name });

    expect(current.getAttribute('aria-current')).toBe('page');
    expect(current.classList.contains('bg-primary')).toBe(true);
    expect(current.classList.contains('text-primary-foreground')).toBe(true);
    expect(navigation.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
    for (const link of within(navigation).getAllByRole('link')) {
      if (link !== current) expect(link.hasAttribute('aria-current')).toBe(false);
    }
    expect(navigation.classList.contains('w-full')).toBe(true);
    expect(navigation.classList.contains('overflow-x-auto')).toBe(true);
  });

  it('keeps Create Story current with query parameters', () => {
    const navigation = renderNav('/product-owner/create?tool=from-input');
    expect(within(navigation).getAllByRole('link', { current: 'page' })).toEqual([
      within(navigation).getByRole('link', { name: 'Create Story' }),
    ]);
  });

  it('leaves all links inactive on an unknown path', () => {
    const navigation = renderNav('/product-owner/unknown');
    expect(navigation.querySelectorAll('[aria-current]')).toHaveLength(0);
  });

  it('links to all eight distinct absolute Product Owner routes', () => {
    const navigation = renderNav('/product-owner/overview');
    const hrefs = within(navigation)
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'));
    expect(hrefs).toHaveLength(8);
    expect(new Set(hrefs)).toEqual(new Set(pages.map(([path]) => path)));
  });
});
