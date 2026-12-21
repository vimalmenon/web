import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { buildNav } from '../nav';
import { AGENT_TOOLS } from '../nav/hubs';
import {
  buildRedirectRoutes,
  getRedirectTarget,
  normalizeRedirectPath,
  ROUTE_REDIRECTS,
  ROUTE_REDIRECT_TABLE,
} from './redirects';

afterEach(cleanup);

const expectedRedirects = {
  '/services': '/architecture',
  '/agents/org-chart': '/agents?tab=org-chart',
  '/blog-writer': '/agents?tab=blog-writer',
  '/youtube-script': '/agents?tab=youtube-script',
  '/product-owner': '/product-owner/overview',
  '/product-owner/backlog': '/stories/backlog',
  '/product-owner/create': '/stories/create',
  '/product-owner/readiness': '/product-owner/backlog?view=readiness',
  '/product-owner/roadmap': '/product-owner/epics?tab=plan',
  '/product-owner/traceability': '/product-owner/epics?tab=dependency',
  '/product-owner/coverage': '/product-owner/backlog?view=readiness#coverage',
  '/product-owner/focus': '/product-owner/create#focus',
  '/stories': '/stories/backlog',
  '/workflow-steps': '/agents?tab=youtube-script',
  '/ask': '/sophia-qa?section=sophia',
  '/qa': '/sophia-qa?section=qa',
};

const expectedLandings = {
  ...expectedRedirects,
  '/product-owner/readiness': '/stories/backlog?view=readiness',
  '/product-owner/coverage': '/stories/backlog?view=readiness#coverage',
  '/product-owner/focus': '/stories/create#focus',
};

describe('redirect table', () => {
  it('contains the expected redirect entries', () => {
    expect(Object.fromEntries(ROUTE_REDIRECTS.map(({ from, to }) => [from, to]))).toEqual(
      expectedRedirects
    );
    expect(new Set(ROUTE_REDIRECTS.map(({ from }) => from)).size).toBe(ROUTE_REDIRECTS.length);
    for (const { from, to, description } of ROUTE_REDIRECTS) {
      expect(description.trim()).not.toBe('');
      expect(from.startsWith('/')).toBe(true);
      expect(to.startsWith('/')).toBe(true);
      expect(from).not.toBe(to);
      expect(expectedRedirects[from as keyof typeof expectedRedirects]).toBe(to);
    }
    expect(ROUTE_REDIRECT_TABLE).toEqual(
      Object.fromEntries(ROUTE_REDIRECTS.map(({ from, to }) => [from, to]))
    );
  });

  it('normalizes redirect paths', () => {
    expect(normalizeRedirectPath(' services/ ')).toBe('/services');
    expect(normalizeRedirectPath('//services///')).toBe('/services');
    expect(normalizeRedirectPath(' / ')).toBe('/');
    expect(normalizeRedirectPath('')).toBe('/');
  });

  it('returns targets only for exact redirect paths', () => {
    for (const [from, to] of Object.entries(expectedRedirects)) {
      expect(getRedirectTarget(from)).toBe(to);
    }
    expect(getRedirectTarget('/services/')).toBe('/architecture');
    for (const path of [
      '/architecture',
      '/agents',
      '/product-owner/overview',
      '/product-owner/epics',
      '/logs',
      '/',
      '/nope',
      '/agents/org-chart/extra',
    ]) {
      expect(getRedirectTarget(path)).toBeNull();
    }
  });

  it.each([
    ['/product-owner/roadmap', '/product-owner/epics?tab=plan'],
    ['/product-owner/traceability', '/product-owner/epics?tab=dependency'],
    ['/product-owner/readiness', '/product-owner/backlog?view=readiness'],
    ['/product-owner/coverage', '/product-owner/backlog?view=readiness#coverage'],
    ['/product-owner/focus', '/product-owner/create#focus'],
  ])('configures legacy route %s to redirect to %s', (from, to) => {
    expect(getRedirectTarget(from)).toBe(to);
  });

  it('keeps nav entries off retired redirect sources', () => {
    const navPaths = buildNav('AI Team').flatMap((item) => [
      item.to ?? '',
      ...('children' in item ? item.children.map((child) => child.to) : []),
    ]);
    navPaths.push(...AGENT_TOOLS.map((tool) => tool.to));
    for (const path of navPaths) {
      expect(ROUTE_REDIRECT_TABLE).not.toHaveProperty(path.split('?')[0] ?? '');
    }
  });
});

function LocationProbe() {
  const location = useLocation();
  return (
    <div data-testid="location">{`${location.pathname}${location.search}${location.hash}`}</div>
  );
}

describe('redirect routes', () => {
  const targets = [
    '/architecture',
    '/agents',
    '/product-owner/overview',
    '/product-owner/epics',
    '/sophia-qa',
    '/stories/backlog',
    '/stories/create',
    '/stories/readiness',
  ];

  it.each(Object.entries(expectedLandings))('redirects %s to %s', (from, target) => {
    render(
      <MemoryRouter initialEntries={[from]}>
        <Routes>
          {buildRedirectRoutes()}
          {targets.map((path) => (
            <Route key={path} path={path} element={<LocationProbe />} />
          ))}
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByTestId('location').textContent).toBe(target);
  });

  it('does not redirect a live route', () => {
    render(
      <MemoryRouter initialEntries={['/architecture']}>
        <Routes>
          {buildRedirectRoutes()}
          <Route
            path="/architecture"
            element={
              <>
                <LocationProbe />
                <span>architecture</span>
              </>
            }
          />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByTestId('location').textContent).toBe('/architecture');
    expect(screen.getByText('architecture')).toBeTruthy();
  });
});
