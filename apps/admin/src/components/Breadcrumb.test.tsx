import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { Breadcrumb } from './Breadcrumb';

afterEach(cleanup);

function renderBreadcrumb(items: { label: string; href?: string }[]) {
  return render(
    <MemoryRouter>
      <Breadcrumb items={items} />
    </MemoryRouter>
  );
}

describe('Breadcrumb', () => {
  it('renders with aria-label', () => {
    renderBreadcrumb([{ label: 'Home' }]);
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeTruthy();
  });

  it('renders items as links when href provided', () => {
    renderBreadcrumb([
      { label: 'Home', href: '/' },
      { label: 'Epics', href: '/work/epics' },
      { label: 'Current' },
    ]);
    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(2);
    expect(links[0].getAttribute('href')).toBe('/');
    expect(links[1].getAttribute('href')).toBe('/work/epics');
  });

  it('marks last item with aria-current', () => {
    renderBreadcrumb([
      { label: 'Home', href: '/' },
      { label: 'Current Page' },
    ]);
    const current = screen.getByText('Current Page');
    expect(current.getAttribute('aria-current')).toBe('page');
  });

  it('renders chevron separators between items', () => {
    renderBreadcrumb([
      { label: 'A', href: '/a' },
      { label: 'B', href: '/b' },
      { label: 'C' },
    ]);
    // Two separators for three items
    const list = screen.getByRole('list');
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(list.querySelectorAll('svg').length).toBeGreaterThanOrEqual(2);
  });

  it('has touch-friendly link targets', () => {
    renderBreadcrumb([
      { label: 'Home', href: '/' },
      { label: 'Page' },
    ]);
    const link = screen.getByRole('link', { name: 'Home' });
    // The link should have min-height class for touch targets
    expect(link.className).toContain('min-h-[44px]');
  });
});
