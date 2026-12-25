import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { buildNav } from '../../nav';
import Breadcrumb from './Breadcrumb';

afterEach(cleanup);

describe('Breadcrumb', () => {
  it('renders only the current Home crumb on /', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Breadcrumb items={buildNav('AI Team')} />
      </MemoryRouter>
    );

    expect(screen.getByText('Home')).toBeTruthy();
    expect(screen.getByText('Home').getAttribute('aria-current')).toBe('page');
    expect(document.querySelectorAll('[aria-current="page"]').length).toBe(1);
  });

  it('renders AI Team as the current crumb on /agents', () => {
    render(
      <MemoryRouter initialEntries={['/agents']}>
        <Breadcrumb items={buildNav('AI Team')} />
      </MemoryRouter>
    );

    expect(screen.getByText('Home')).toBeTruthy();
    expect(screen.getByText('AI Team')).toBeTruthy();
    expect(screen.getByText('AI Team').getAttribute('aria-current')).toBe('page');
    expect(screen.queryByText('Org chart')).toBeNull();
  });

  it.each([
    ['/logs', 'Logs', ['/', '/observability']],
    ['/infrastructure/architecture', 'Architecture', ['/', '/observability']],
    ['/observability', 'Observability', ['/']],
    ['/agents?tab=blog-writer', 'AI Team', ['/']],
  ] as const)('shows the correct breadcrumb trail on %s', (path, current, ancestorPaths) => {
    render(
      <MemoryRouter initialEntries={[path]}>
        <Breadcrumb items={buildNav('AI Team')} />
      </MemoryRouter>
    );

    const navigation = screen.getByRole('navigation', { name: 'Breadcrumb' });
    const crumbs = within(navigation);
    expect(crumbs.getByRole('link', { name: 'Home' }).getAttribute('href')).toBe('/');
    if (ancestorPaths.length === 2) {
      expect(crumbs.getByRole('link', { name: 'Observability' }).getAttribute('href')).toBe(
        '/observability'
      );
    }
    expect(crumbs.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(
      ancestorPaths
    );
    expect(Array.from(navigation.querySelectorAll('[aria-current="page"]'))).toEqual([
      crumbs.getByText(current),
    ]);
  });

  it('falls back to Home for an unmatched route', () => {
    render(
      <MemoryRouter initialEntries={['/work/messages']}>
        <Breadcrumb items={buildNav('AI Team')} />
      </MemoryRouter>
    );

    expect(screen.getByText('Home')).toBeTruthy();
    expect(screen.queryByText('AI Team')).toBeNull();
  });
});
