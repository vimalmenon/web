import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import YouTubeScriptPage from './YouTubeScriptPage';

afterEach(cleanup);

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/work/youtube-script']}>
      <Routes>
        <Route path="/work/youtube-script" element={<YouTubeScriptPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('YouTubeScriptPage', () => {
  it('renders the page heading', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'YouTube Script', level: 1 })).toBeTruthy();
  });

  it('does not show a profile dropdown', () => {
    renderPage();
    expect(screen.queryByLabelText('Active profile')).toBeNull();
  });

  it('renders the summary cards', () => {
    renderPage();
    expect(screen.getByText('Drafts')).toBeTruthy();
    expect(screen.getByText('In review')).toBeTruthy();
    expect(screen.getByText('Ready to publish')).toBeTruthy();
  });

  it('renders the script drafts', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Script Drafts', level: 2 })).toBeTruthy();
    expect(screen.getByText('Getting started with the admin console')).toBeTruthy();
    expect(screen.getByText('How the AI team routes a story')).toBeTruthy();
  });

  it('shows draft status badges', () => {
    renderPage();
    expect(screen.getAllByText('Draft').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('In Review')).toBeTruthy();
    expect(screen.getByText('Ready')).toBeTruthy();
  });

  it('links to related pages', () => {
    renderPage();
    const workStories = screen.getByRole('link', { name: /Work Stories/i });
    expect(workStories.getAttribute('href')).toBe('/work/stories');

    const blogScript = screen.getByRole('link', { name: /Blog Script/i });
    expect(blogScript.getAttribute('href')).toBe('/work/blog-script');
  });
});
