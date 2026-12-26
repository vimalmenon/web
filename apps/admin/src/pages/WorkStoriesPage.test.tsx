import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import WorkStoriesPage from './WorkStoriesPage';

afterEach(cleanup);

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/work/stories']}>
      <Routes>
        <Route path="/work/stories" element={<WorkStoriesPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('WorkStoriesPage', () => {
  it('renders the page heading', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Work Stories', level: 1 })).toBeTruthy();
  });

  it('does not show a profile dropdown', () => {
    renderPage();
    expect(screen.queryByLabelText('Active profile')).toBeNull();
  });

  it('renders the summary cards', () => {
    renderPage();
    expect(screen.getByText('Categories')).toBeTruthy();
    expect(screen.getByText('Overall complete')).toBeTruthy();
    expect(screen.getByText('In flight')).toBeTruthy();
  });

  it('renders the story categories with completion', () => {
    renderPage();
    const section = screen
      .getByRole('heading', { name: 'Story Categories', level: 2 })
      .closest('section')!;
    for (const name of ['Backlog', 'Grooming', 'In Progress', 'QA Review', 'Done']) {
      expect(within(section).getByText(name)).toBeTruthy();
    }
    expect(within(section).getByText('100%')).toBeTruthy();
    expect(within(section).getByText('50%')).toBeTruthy();
    expect(within(section).getByText('45 of 81 complete')).toBeTruthy();
  });

  it('renders progress bars for each category', () => {
    renderPage();
    expect(screen.getByRole('progressbar', { name: 'Backlog completion' })).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: 'Done completion' })).toBeTruthy();
  });

  it('links to the story sub-pages', () => {
    renderPage();
    const subpages = screen
      .getByRole('heading', { name: 'Sub-pages', level: 2 })
      .closest('section')!;
    const burndown = within(subpages).getByRole('link', { name: /Burndown/i });
    expect(burndown.getAttribute('href')).toBe('/work/stories/burndown');

    const improvements = within(subpages).getByRole('link', { name: /Improvements/i });
    expect(improvements.getAttribute('href')).toBe('/work/stories/improvements');
  });
});
