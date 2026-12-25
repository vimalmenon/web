import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import BlogScriptPage from './BlogScriptPage';

afterEach(cleanup);

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/work/blog-script']}>
      <Routes>
        <Route path="/work/blog-script" element={<BlogScriptPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('BlogScriptPage', () => {
  it('renders the page heading', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Blog Script', level: 1 })).toBeTruthy();
  });

  it('does not show a profile dropdown', () => {
    renderPage();
    expect(screen.queryByLabelText('Active profile')).toBeNull();
  });

  it('renders the summary cards', () => {
    renderPage();
    expect(screen.getByText('Drafts')).toBeTruthy();
    expect(screen.getByText('In review')).toBeTruthy();
    expect(screen.getByText('Published posts')).toBeTruthy();
  });

  it('renders the blog drafts', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Blog Drafts', level: 2 })).toBeTruthy();
    expect(screen.getByText('Shipping faster with shared components')).toBeTruthy();
    expect(screen.getByText('How the AI team reviews stories')).toBeTruthy();
  });

  it('shows draft status badges', () => {
    renderPage();
    expect(screen.getAllByText('Draft').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('In Review')).toBeTruthy();
    expect(screen.getByText('Published')).toBeTruthy();
  });

  it('links to related pages', () => {
    renderPage();
    const workStories = screen.getByRole('link', { name: /Work Stories/i });
    expect(workStories.getAttribute('href')).toBe('/work/stories');

    const youtubeScript = screen.getByRole('link', { name: /YouTube Script/i });
    expect(youtubeScript.getAttribute('href')).toBe('/work/youtube-script');
  });
});
