import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import PageEnhancementPage from './PageEnhancementPage';

afterEach(cleanup);

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/work/page-enhancement']}>
      <Routes>
        <Route path="/work/page-enhancement" element={<PageEnhancementPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('PageEnhancementPage', () => {
  it('renders the page heading', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Page Enhancement', level: 1 })).toBeTruthy();
  });

  it('does not show a profile dropdown', () => {
    renderPage();
    expect(screen.queryByLabelText('Active profile')).toBeNull();
  });

  it('renders the summary cards', () => {
    renderPage();
    expect(screen.getByText('Tracked pages')).toBeTruthy();
    expect(screen.getByText('In progress')).toBeTruthy();
    expect(screen.getByText('Shipped enhancements')).toBeTruthy();
  });

  it('renders the enhancements', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Enhancements', level: 2 })).toBeTruthy();
    expect(screen.getByText('/team/apollo')).toBeTruthy();
    expect(screen.getByText('/work/marketing')).toBeTruthy();
    expect(screen.getByText('Remove profile dropdown')).toBeTruthy();
  });

  it('shows enhancement status badges', () => {
    renderPage();
    expect(screen.getByText('Shipped')).toBeTruthy();
    expect(screen.getByText('In Progress')).toBeTruthy();
    expect(screen.getAllByText('Pending').length).toBeGreaterThanOrEqual(1);
  });

  it('links to related pages', () => {
    renderPage();
    const workStories = screen.getByRole('link', { name: /Work Stories/i });
    expect(workStories.getAttribute('href')).toBe('/work/stories');

    const improvements = screen.getByRole('link', { name: /Improvements/i });
    expect(improvements.getAttribute('href')).toBe('/work/stories/improvements');
  });
});
