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
    expect(screen.getAllByRole('navigation', { name: 'Breadcrumb' })).toHaveLength(1);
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
    [
      '/logs',
      'Logs',
      [
        ['Home', '/'],
        ['Observability', '/observability'],
      ],
    ],
    [
      '/infrastructure/architecture',
      'Architecture',
      [
        ['Home', '/'],
        ['Infrastructure', '/infrastructure/services'],
      ],
    ],
    ['/observability', 'Observability', [['Home', '/']]],
    ['/agents?tab=blog-writer', 'AI Team', [['Home', '/']]],
  ] as const)('shows the correct breadcrumb trail on %s', (path, current, ancestors) => {
    render(
      <MemoryRouter initialEntries={[path]}>
        <Breadcrumb items={buildNav('AI Team')} />
      </MemoryRouter>
    );

    const navigations = screen.getAllByRole('navigation', { name: 'Breadcrumb' });
    expect(navigations).toHaveLength(1);
    const navigation = navigations[0];
    const crumbs = within(navigation);
    for (const [name, href] of ancestors) {
      expect(crumbs.getByRole('link', { name }).getAttribute('href')).toBe(href);
    }
    expect(crumbs.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(
      ancestors.map(([, href]) => href)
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
    expect(screen.getAllByRole('navigation', { name: 'Breadcrumb' })).toHaveLength(1);
  });
});
