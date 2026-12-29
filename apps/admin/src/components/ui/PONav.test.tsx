import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { ROUTE_REDIRECT_TABLE } from '../../routes/redirects';
import { PONav } from './PONav';

const pages = [
  ['/team/product-owner/overview', 'Overview'],
  ['/team/product-owner/epics', 'Epics'],
  ['/stories/backlog', 'Backlog'],
  ['/stories/create', 'Create'],
  ['/about', 'About'],
];

function renderNav(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <PONav />
    </MemoryRouter>
  );
  const navigations = screen.getAllByRole('navigation', { name: 'Product owner pages' });
  expect(navigations).toHaveLength(1);
  return navigations[0];
}

afterEach(cleanup);

describe('PONav', () => {
  it('exposes aria-expanded and aria-controls pointing at the controlled panel id', () => {
    const navigation = renderNav('/team/product-owner/overview');
    const toggle = screen.getByRole('button', { name: 'Collapse Product Owner pages' });
    const panel = document.getElementById('po-nav-panel');

    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(toggle.getAttribute('aria-controls')).toBe('po-nav-panel');
    expect(panel).not.toBeNull();
    expect(toggle.getAttribute('aria-controls')).toBe(panel?.id);
    expect(panel?.contains(navigation)).toBe(true);
    expect(panel?.hasAttribute('hidden')).toBe(false);
  });

  it('flips aria-expanded between true and false when the toggle is clicked', async () => {
    const user = userEvent.setup();
    const navigation = renderNav('/team/product-owner/overview');
    const toggle = screen.getByRole('button', { name: 'Collapse Product Owner pages' });
    const panel = document.getElementById('po-nav-panel');

    await user.click(toggle);

    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.getByRole('button', { name: 'Expand Product Owner pages' })).toBe(toggle);
    expect(panel?.hasAttribute('hidden')).toBe(true);
    expect(screen.queryByRole('navigation', { name: 'Product owner pages' })).toBeNull();

    await user.click(toggle);

    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('button', { name: 'Collapse Product Owner pages' })).toBe(toggle);
    expect(panel?.hasAttribute('hidden')).toBe(false);
    expect(screen.getByRole('navigation', { name: 'Product owner pages' })).toBe(navigation);
  });

  it('renders all product owner page links', () => {
    render(
      <MemoryRouter initialEntries={['/team/product-owner/overview']}>
        <PONav />
      </MemoryRouter>
    );

    for (const [, name] of pages) {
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

  it('keeps Epics current with query parameters', () => {
    const navigation = renderNav('/team/product-owner/epics?tab=plan');
    expect(within(navigation).getAllByRole('link', { current: 'page' })).toEqual([
      within(navigation).getByRole('link', { name: 'Epics' }),
    ]);
  });

  it('leaves all links inactive on an unknown path', () => {
    const navigation = renderNav('/team/product-owner/unknown');
    expect(navigation.querySelectorAll('[aria-current]')).toHaveLength(0);
  });

  it('keeps the active About link a keyboard-visible touch target', () => {
    const navigation = renderNav('/about');
    const about = within(navigation).getByRole('link', { name: 'About' });

    expect(about.classList.contains('min-h-11')).toBe(true);
    expect(about.classList.contains('focus-visible:outline-primary')).toBe(true);
    expect(about.getAttribute('aria-current')).toBe('page');
  });

  it('links to Epics and four other distinct live routes without redirects', () => {
    const navigation = renderNav('/team/product-owner/overview');
    expect(within(navigation).getByRole('link', { name: 'Epics' }).getAttribute('href')).toBe(
      '/team/product-owner/epics'
    );
    const hrefs = within(navigation)
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'));
    expect(hrefs).toHaveLength(5);
    expect(new Set(hrefs)).toEqual(new Set(pages.map(([path]) => path)));
    for (const href of hrefs) expect(ROUTE_REDIRECT_TABLE).not.toHaveProperty(href ?? '');
  });
});
