import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ApolloPage from './ApolloPage';
import { ActiveProfileProvider } from '../lib/activeProfile';

vi.mock('../lib/helios', async (importOriginal) => ({
  ...(await importOriginal()),
  listItems: vi.fn().mockResolvedValue([]),
  getProfilesHealth: vi.fn().mockResolvedValue({
    profiles: [
      { name: 'admin', warnings: [] },
      { name: 'vimalmenon', warnings: [] },
      { name: 'completeautomate', warnings: [] },
    ],
    active_profile: 'admin',
    generated_at: '2026-12-25T00:00:00+00:00',
  }),
  getProfilesDrift: vi.fn().mockResolvedValue({
    profiles: [],
    generated_at: '2026-12-25T00:00:00+00:00',
  }),
}));

afterEach(cleanup);

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/team/apollo']}>
      <ActiveProfileProvider>
        <Routes>
          <Route path="/team/apollo" element={<ApolloPage />} />
        </Routes>
      </ActiveProfileProvider>
    </MemoryRouter>
  );
}

describe('ApolloPage', () => {
  it('renders the page heading', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Apollo', level: 1 })).toBeTruthy();
  });

  it('shows the profile dropdown', () => {
    renderPage();
    expect(screen.getByLabelText('Active profile')).toBeTruthy();
  });

  it('renders the role overview section', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Role Overview', level: 2 })).toBeTruthy();
    expect(screen.getByText(/implementation-ready stories/i)).toBeTruthy();
  });

  it('renders core responsibilities', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Core Responsibilities', level: 2 })).toBeTruthy();
    expect(screen.getByText('Implementation')).toBeTruthy();
    expect(screen.getByText('Build & Tooling')).toBeTruthy();
    expect(screen.getByText('Execution Discipline')).toBeTruthy();
    expect(screen.getByText('Delivery')).toBeTruthy();
  });

  it('renders key tasks', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Key Tasks', level: 2 })).toBeTruthy();
    expect(screen.getByText(/Implement stories picked by the Product Owner/i)).toBeTruthy();
    expect(screen.getByText(/Run build, lint, and tests locally/i)).toBeTruthy();
  });

  it('renders collaboration section', () => {
    renderPage();
    const collab = screen
      .getByRole('heading', { name: 'Collaboration', level: 2 })
      .closest('section')!;
    expect(collab).toBeTruthy();
    expect(within(collab).getByText('Code Analyst')).toBeTruthy();
    expect(within(collab).getByText('Product Owner')).toBeTruthy();
    expect(within(collab).getByText('Quality Analyst')).toBeTruthy();
    expect(within(collab).getByText('Oracle')).toBeTruthy();
  });

  it('shows the Execution Agent badge', () => {
    renderPage();
    expect(screen.getByText('Execution Agent')).toBeTruthy();
  });

  it('includes related links to Code Analyst and team overview', () => {
    renderPage();
    const codeAnalystLink = screen.getByRole('link', { name: /Code Analyst/i });
    expect(codeAnalystLink).toBeTruthy();
    expect(codeAnalystLink.getAttribute('href')).toBe('/team/code-analyst');

    const teamLink = screen.getByRole('link', { name: /Team Overview/i });
    expect(teamLink).toBeTruthy();
    expect(teamLink.getAttribute('href')).toBe('/team');
  });
});
