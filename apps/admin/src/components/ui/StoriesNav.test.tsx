import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it } from 'vitest';
import { StoriesNav } from './StoriesNav';

const pages = [
  ['/stories/backlog', 'Backlog'],
  ['/stories/grooming', 'Grooming'],
  ['/stories/create', 'Create Story'],
  ['/stories/qa-review', 'QA Review'],
  ['/work/stories/epics', 'Epics'],
  ['/stories/readiness', 'Readiness'],
  ['/stories/retro', 'Retro'],
  ['/work/stories/burndown', 'Burndown'],
  ['/work/stories/improvements', 'Improvements'],
];

function renderNav(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <StoriesNav />
    </MemoryRouter>
  );
  const navigations = screen.getAllByRole('navigation', { name: 'Story pages' });
  expect(navigations).toHaveLength(1);
  return navigations[0];
}

afterEach(cleanup);

it('provides distinct absolute links with scrollable, touch-sized tabs', () => {
  const nav = renderNav('/stories/backlog');
  const links = within(nav).getAllByRole('link');
  expect(nav.classList.contains('overflow-x-auto')).toBe(true);
  expect(links.map((link) => [link.getAttribute('href'), link.textContent])).toEqual(pages);
  expect(links.every((link) => link.classList.contains('min-h-11'))).toBe(true);
});

it.each([...pages, ['/stories/create?tool=from-input', 'Create Story']])(
  'marks %s as the only current page',
  (path, name) => {
    const navigation = within(renderNav(path));
    expect(navigation.getAllByRole('link', { current: 'page' })).toEqual([
      navigation.getByRole('link', { name }),
    ]);
  }
);

it('marks no tab active on an unlisted story route', () => {
  expect(
    within(renderNav('/stories/COM-1124')).queryByRole('link', { current: 'page' })
  ).toBeNull();
});
