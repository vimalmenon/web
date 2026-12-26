import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import MarketingPage from './MarketingPage';

afterEach(cleanup);

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/work/marketing']}>
      <Routes>
        <Route path="/work/marketing" element={<MarketingPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('MarketingPage', () => {
  it('renders the page heading', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Marketing', level: 1 })).toBeTruthy();
  });

  it('does not show a profile dropdown', () => {
    renderPage();
    expect(screen.queryByLabelText('Active profile')).toBeNull();
  });

  it('renders the summary cards', () => {
    renderPage();
    expect(screen.getByText('Total campaigns')).toBeTruthy();
    expect(screen.getByText('Active now')).toBeTruthy();
    expect(screen.getByText('Completed campaigns')).toBeTruthy();
  });

  it('renders the campaigns', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Campaigns', level: 2 })).toBeTruthy();
    expect(screen.getByText('Admin console launch')).toBeTruthy();
    expect(screen.getByText('AI team explainer series')).toBeTruthy();
  });

  it('shows campaign status badges', () => {
    renderPage();
    expect(screen.getAllByText('Active').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Completed')).toBeTruthy();
    expect(screen.getByText('Planned')).toBeTruthy();
  });

  it('links to related pages', () => {
    renderPage();
    const workStories = screen.getByRole('link', { name: /Work Stories/i });
    expect(workStories.getAttribute('href')).toBe('/work/stories');

    const blogScript = screen.getByRole('link', { name: /Blog Script/i });
    expect(blogScript.getAttribute('href')).toBe('/work/blog-script');
  });
});
