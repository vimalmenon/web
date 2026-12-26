import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import ImprovementsPage from './ImprovementsPage';

afterEach(cleanup);

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/work/stories/improvements']}>
      <Routes>
        <Route path="/work/stories/improvements" element={<ImprovementsPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('ImprovementsPage', () => {
  it('renders the page heading', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Improvements', level: 1 })).toBeTruthy();
  });

  it('does not show a profile dropdown', () => {
    renderPage();
    expect(screen.queryByLabelText('Active profile')).toBeNull();
  });

  it('renders the suggestions overview', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Suggestions', level: 2 })).toBeTruthy();
    expect(screen.getByText('6 open')).toBeTruthy();
  });

  it('groups suggestions by source', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Code Analyst', level: 2 })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Product Owner', level: 2 })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Oracle', level: 2 })).toBeTruthy();
  });

  it('renders individual suggestions', () => {
    renderPage();
    expect(screen.getByText('Raise test coverage on route inventory')).toBeTruthy();
    expect(screen.getByText('Split large stories into smaller deliveries')).toBeTruthy();
    expect(screen.getByText('Prefer shared components over one-off layouts')).toBeTruthy();
  });

  it('links back to related story pages', () => {
    renderPage();
    const workStories = screen.getByRole('link', { name: /Work Stories/i });
    expect(workStories.getAttribute('href')).toBe('/work/stories');

    const burndown = screen.getByRole('link', { name: /Burndown/i });
    expect(burndown.getAttribute('href')).toBe('/work/stories/burndown');
  });
});
