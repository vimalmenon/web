import { cleanup, render, screen, within } from '@testing-library/react';
// @ts-expect-error The admin app does not include Node typings; these are test-only imports.
import { readFileSync } from 'node:fs';
// @ts-expect-error Use Node's file URLs rather than jsdom's URL implementation.
import { URL as NodeURL } from 'node:url';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it } from 'vitest';
import { PONav } from '../components/ui/PONav';
import { buildNav } from '../nav';
import About from './About';

afterEach(cleanup);

it('renders one page heading and four labelled sections in order', () => {
  const { container, getByRole } = render(<About />);

  expect(container.querySelectorAll('h1')).toHaveLength(1);
  expect(getByRole('heading', { level: 1, name: 'About' })).toBeDefined();

  const sections = container.querySelectorAll('section');
  expect(sections).toHaveLength(4);
  expect(container.querySelectorAll('h2')).toHaveLength(4);

  const headings = [
    ['Career', 'about-career'],
    ['AZ-104 study', 'about-az104'],
    ['Homelab', 'about-homelab'],
    ['Rust and trading', 'about-rust-trading'],
  ];

  sections.forEach((section, index) => {
    const [name, id] = headings[index];
    const heading = within(section).getByRole('heading', { level: 2, name });
    expect(heading.id).toBe(id);
    expect(section.getAttribute('aria-labelledby')).toBe(heading.id);
  });
});

it('renders the About nav link pointing at the About route', () => {
  render(
    <MemoryRouter initialEntries={['/about']}>
      <PONav />
    </MemoryRouter>
  );

  const aboutLink = screen.getByRole('link', { name: 'About' });
  const href = aboutLink.getAttribute('href');
  expect(href).toBe('/about');
  expect(`${href}/`).toBe('/about/');
  expect(aboutLink.getAttribute('aria-current')).toBe('page');
});

it('exposes About in the shared app navigation with the About href', () => {
  const old = buildNav('AI Team').find(({ text }) => text === 'Old');
  const entry = 'children' in old ? old.children.find(({ text }) => text === 'About') : undefined;

  expect(entry).toBeDefined();
  expect(entry?.to).toBe('/about');
  expect(`${entry?.to}/`).toBe('/about/');
});

it('uses the shared UI barrel and declares four semantic sections', () => {
  const source: string = readFileSync(new NodeURL('./About.tsx', import.meta.url), 'utf8');

  expect(source).toMatch(
    /import\s*{\s*Card\s*,\s*PageHeader\s*}\s*from\s*['"]\.\.\/components\/ui['"]/
  );
  expect(source.match(/<section\b/g)).toHaveLength(4);
  expect(source).not.toMatch(/<(?:header|h1)\b/);
});

it('is mobile-first at 375px with break-words headings and no fixed widths or truncation', () => {
  const { container } = render(<About />);

  const grid = container.querySelector('.grid');
  expect(grid?.className).toContain('w-full');
  expect(grid?.className).toContain('max-w-full');
  expect(grid?.className).toContain('grid-cols-1');
  expect(grid?.className).toContain('sm:grid-cols-2');
  expect(grid?.className).toContain('lg:grid-cols-3');

  const headings = container.querySelectorAll('h1, h2');
  expect(headings.length).toBeGreaterThan(0);
  headings.forEach((heading) => {
    expect(heading.className).toContain('break-words');
  });

  const markup = container.innerHTML;
  expect(markup).not.toMatch(/\btruncate\b/);
  expect(markup).not.toMatch(/w-\[\d+px\]/);
  expect(markup).not.toMatch(/whitespace-nowrap/);
});
