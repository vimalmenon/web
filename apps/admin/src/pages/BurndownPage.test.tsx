import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import BurndownPage from './BurndownPage';

afterEach(cleanup);

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/work/stories/burndown']}>
      <Routes>
        <Route path="/work/stories/burndown" element={<BurndownPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('BurndownPage', () => {
  it('renders the page heading', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Burndown', level: 1 })).toBeTruthy();
  });

  it('does not show a profile dropdown', () => {
    renderPage();
    expect(screen.queryByLabelText('Active profile')).toBeNull();
  });

  it('renders the sprint summary cards', () => {
    renderPage();
    expect(screen.getByText('Sprint length')).toBeTruthy();
    expect(screen.getByText('Starting work')).toBeTruthy();
    expect(screen.getByText('Remaining today')).toBeTruthy();
    expect(screen.getByText('10 days')).toBeTruthy();
    expect(screen.getByText('40 stories')).toBeTruthy();
  });

  it('renders the burndown chart', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Burndown Chart', level: 2 })).toBeTruthy();
    expect(screen.getByRole('img', { name: /ideal and actual remaining work/i })).toBeTruthy();
  });

  it('renders the ideal and actual legend', () => {
    renderPage();
    expect(screen.getByText('Ideal')).toBeTruthy();
    expect(screen.getByText('Actual')).toBeTruthy();
  });

  it('links back to related story pages', () => {
    renderPage();
    const workStories = screen.getByRole('link', { name: /Work Stories/i });
    expect(workStories.getAttribute('href')).toBe('/work/stories');

    const improvements = screen.getByRole('link', { name: /Improvements/i });
    expect(improvements.getAttribute('href')).toBe('/work/stories/improvements');
  });
});
