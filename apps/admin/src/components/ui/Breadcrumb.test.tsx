import { cleanup, render, screen } from '@testing-library/react';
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

  it('renders the AI Team and Code Analyst crumbs', () => {
    render(
      <MemoryRouter initialEntries={['/code-analyst']}>
        <Breadcrumb items={buildNav('AI Team')} />
      </MemoryRouter>
    );

    expect(screen.getByText('AI Team')).toBeTruthy();
    expect(screen.getByText('Code Analyst')).toBeTruthy();
    expect(screen.getByText('Code Analyst').getAttribute('aria-current')).toBe('page');
    expect(screen.getByText('AI Team').closest('a')?.getAttribute('href')).toBe('/agents');
    expect(document.querySelectorAll('[aria-current="page"]').length).toBe(1);
  });

  it('renders Org chart as the current crumb', () => {
    render(
      <MemoryRouter initialEntries={['/agents/org-chart']}>
        <Breadcrumb items={buildNav('AI Team')} />
      </MemoryRouter>
    );

    expect(screen.getByText('Home')).toBeTruthy();
    expect(screen.getByText('AI Team')).toBeTruthy();
    expect(screen.getByText('Org chart')).toBeTruthy();
    expect(screen.getByText('Org chart').getAttribute('aria-current')).toBe('page');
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

  it('falls back to Home for an unmatched route', () => {
    render(
      <MemoryRouter initialEntries={['/messages']}>
        <Breadcrumb items={buildNav('AI Team')} />
      </MemoryRouter>
    );

    expect(screen.getByText('Home')).toBeTruthy();
    expect(screen.queryByText('AI Team')).toBeNull();
  });
});
