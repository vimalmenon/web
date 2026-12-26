import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import QualityAnalystPage from './QualityAnalystPage';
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
    <MemoryRouter initialEntries={['/team/quality-analyst']}>
      <ActiveProfileProvider>
        <Routes>
          <Route path="/team/quality-analyst" element={<QualityAnalystPage />} />
        </Routes>
      </ActiveProfileProvider>
    </MemoryRouter>
  );
}

describe('QualityAnalystPage', () => {
  it('renders the page heading', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Quality Analyst', level: 1 })).toBeTruthy();
  });

  it('shows the profile dropdown', () => {
    renderPage();
    expect(screen.getByLabelText('Active profile')).toBeTruthy();
  });

  it('renders the role overview section', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Role Overview', level: 2 })).toBeTruthy();
    expect(screen.getByText(/Quality Analyst ensures that all delivered work/i)).toBeTruthy();
  });

  it('renders core responsibilities', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Core Responsibilities', level: 2 })).toBeTruthy();
    expect(screen.getByText('Acceptance Criteria Review')).toBeTruthy();
    expect(screen.getByText('Regression Testing')).toBeTruthy();
    expect(screen.getByText('Quality Gates')).toBeTruthy();
    expect(screen.getByText('Risk Assessment')).toBeTruthy();
  });

  it('renders key tasks', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Key Tasks', level: 2 })).toBeTruthy();
    expect(screen.getByText(/Review user stories for testability/i)).toBeTruthy();
    expect(screen.getByText(/Perform regression testing/i)).toBeTruthy();
  });

  it('renders collaboration section', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Collaboration', level: 2 })).toBeTruthy();
    expect(screen.getByText('Product Owner')).toBeTruthy();
    expect(screen.getByText('Code Analyst')).toBeTruthy();
    expect(screen.getByText('Oracle')).toBeTruthy();
    expect(screen.getByText('SEO Agent')).toBeTruthy();
  });

  it('shows the QA & Review badge', () => {
    renderPage();
    expect(screen.getByText('QA & Review')).toBeTruthy();
  });

  it('includes related links to QA review queue and team overview', () => {
    renderPage();
    const qaLink = screen.getByRole('link', { name: /QA Review Queue/i });
    expect(qaLink).toBeTruthy();
    expect(qaLink.getAttribute('href')).toBe('/stories/qa-review');

    const teamLink = screen.getByRole('link', { name: /Team Overview/i });
    expect(teamLink).toBeTruthy();
    expect(teamLink.getAttribute('href')).toBe('/team');
  });
});
