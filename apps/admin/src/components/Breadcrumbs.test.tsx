import { act, cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import {
  BreadcrumbProvider,
  useBreadcrumbTrail,
  type BreadcrumbSegment,
} from '../context/BreadcrumbContext';
import { Breadcrumbs } from './Breadcrumbs';

afterEach(cleanup);

function TrailSetter({ trail }: { trail: BreadcrumbSegment[] }) {
  useBreadcrumbTrail(trail);
  return null;
}

function renderWithProvider(trail?: BreadcrumbSegment[], fallback?: BreadcrumbSegment[]) {
  return render(
    <MemoryRouter initialEntries={['/work/epics/COM-1']}>
      <BreadcrumbProvider fallbackTrail={fallback}>
        {trail && <TrailSetter trail={trail} />}
        <Breadcrumbs fallbackTrail={fallback} />
      </BreadcrumbProvider>
    </MemoryRouter>
  );
}

describe('Breadcrumbs', () => {
  it('renders the default Home fallback when no trail is set', () => {
    render(
      <MemoryRouter>
        <Breadcrumbs />
      </MemoryRouter>
    );
    const nav = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(nav).toBeTruthy();
    expect(screen.getByText('Home').getAttribute('aria-current')).toBe('page');
  });

  it('renders fallbackTrail links when no page trail is set', () => {
    const fallback: BreadcrumbSegment[] = [
      { label: 'Home', to: '/' },
      { label: 'Work', to: '/work/epics' },
      { label: 'Epics', to: '/work/epics' },
    ];
    renderWithProvider(undefined, fallback);

    const links = screen.getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/', '/work/epics']);
    expect(screen.getByText('Epics').getAttribute('aria-current')).toBe('page');
  });

  it('renders the trail set by a page via useBreadcrumbTrail', () => {
    renderWithProvider([{ label: 'Epics', to: '/work/epics' }, { label: 'COM-1' }]);

    expect(screen.getByRole('link', { name: 'Epics' }).getAttribute('href')).toBe('/work/epics');
    const current = screen.getByText('COM-1');
    expect(current.getAttribute('aria-current')).toBe('page');
  });

  it('reverts to fallback after popstate (browser back/forward)', () => {
    const fallback: BreadcrumbSegment[] = [
      { label: 'Home', to: '/' },
      { label: 'Work', to: '/work/epics' },
    ];
    renderWithProvider([{ label: 'Epics', to: '/work/epics' }, { label: 'COM-1' }], fallback);
    expect(screen.getByText('COM-1')).toBeTruthy();

    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    expect(screen.queryByText('COM-1')).toBeNull();
    expect(screen.getByText('Work')).toBeTruthy();
  });
});
