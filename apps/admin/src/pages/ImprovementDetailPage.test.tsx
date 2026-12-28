import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import ImprovementDetailPage from './ImprovementDetailPage';

afterEach(cleanup);

function renderPage(id: string) {
  return render(
    <MemoryRouter initialEntries={[`/work/stories/improvements/${id}`]}>
      <Routes>
        <Route path="/work/stories/improvements/:id" element={<ImprovementDetailPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('ImprovementDetailPage', () => {
  it('shows a loading skeleton initially', () => {
    renderPage('imp-1');
    expect(screen.getByText('Loading improvement details')).toBeTruthy();
  });

  it('renders all improvement fields after loading', async () => {
    renderPage('imp-1');

    await waitFor(
      () => {
        expect(screen.getByRole('heading', { name: /Raise test coverage/i })).toBeTruthy();
      },
      { timeout: 1000 }
    );

    expect(screen.getByText(/Add regression tests for the route manifest/i)).toBeTruthy();
    expect(screen.getByText(/Route manifest has 90%\+ coverage/i)).toBeTruthy();
    expect(screen.getByText('Proposed')).toBeTruthy();
    expect(screen.getByText('Priority 2')).toBeTruthy();
    expect(screen.getByText('Code Quality')).toBeTruthy();
    expect(screen.getByText('Backend')).toBeTruthy();
    expect(screen.getByText('Code Analyst')).toBeTruthy();
    const dateElements = screen.getAllByText(/Dec 20, 2026/i);
    expect(dateElements.length).toBeGreaterThanOrEqual(1);
  });

  it('shows 404 error for unknown improvement', async () => {
    renderPage('unknown-id');

    await waitFor(
      () => {
        expect(screen.getByText('Improvement not found.')).toBeTruthy();
      },
      { timeout: 1000 }
    );
  });

  it('renders evidence URLs as clickable links', async () => {
    renderPage('imp-1');

    await waitFor(
      () => {
        expect(screen.getByRole('heading', { name: /Raise test coverage/i })).toBeTruthy();
      },
      { timeout: 1000 }
    );

    const links = screen.getAllByRole('link');
    const evidenceLinks = links.filter((link) => link.getAttribute('href')?.startsWith('https://'));
    expect(evidenceLinks.length).toBeGreaterThan(0);
    expect(evidenceLinks[0].getAttribute('href')).toBe(
      'https://github.com/vimalmenon/web/pull/123'
    );
    expect(evidenceLinks[0].getAttribute('target')).toBe('_blank');
    expect(evidenceLinks[0].getAttribute('rel')).toContain('noopener');
  });

  it('shows Approve/Reject/Delay buttons for proposed status', async () => {
    renderPage('imp-1');

    await waitFor(
      () => {
        expect(screen.getByRole('heading', { name: /Raise test coverage/i })).toBeTruthy();
      },
      { timeout: 1000 }
    );

    expect(screen.getByRole('button', { name: /Approve/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Reject/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Delay/i })).toBeTruthy();
  });

  it('does not show action buttons for approved status', async () => {
    renderPage('imp-2');

    await waitFor(
      () => {
        expect(screen.getByRole('heading', { name: /Extract shared progress-bar/i })).toBeTruthy();
      },
      { timeout: 1000 }
    );

    expect(screen.queryByRole('button', { name: /Approve/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Reject/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Delay/i })).toBeNull();
  });

  it('shows story and epic links for converted status', async () => {
    renderPage('imp-3');

    await waitFor(
      () => {
        expect(screen.getByRole('heading', { name: /Split large stories/i })).toBeTruthy();
      },
      { timeout: 1000 }
    );

    expect(screen.getByText('Converted')).toBeTruthy();
    expect(screen.getByText('Converted To')).toBeTruthy();

    const storyLink = screen.getByRole('link', { name: /^COM-100$/i });
    expect(storyLink.getAttribute('href')).toBe('/work/stories/epics/COM-100');

    const epicLink = screen.getByRole('link', { name: /^COM-10$/i });
    expect(epicLink.getAttribute('href')).toBe('/work/stories/epics/COM-10');
  });

  it('updates status when Approve button is clicked', async () => {
    renderPage('imp-1');

    await waitFor(
      () => {
        expect(screen.getByRole('heading', { name: /Raise test coverage/i })).toBeTruthy();
      },
      { timeout: 1000 }
    );

    expect(screen.getByText('Proposed')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Approve/i }));

    await waitFor(
      () => {
        expect(screen.getByText('Approved')).toBeTruthy();
      },
      { timeout: 1000 }
    );

    expect(screen.queryByRole('button', { name: /Approve/i })).toBeNull();
  });

  it('updates status when Reject button is clicked', async () => {
    renderPage('imp-1');

    await waitFor(
      () => {
        expect(screen.getByRole('heading', { name: /Raise test coverage/i })).toBeTruthy();
      },
      { timeout: 1000 }
    );

    fireEvent.click(screen.getByRole('button', { name: /Reject/i }));

    await waitFor(
      () => {
        expect(screen.getByText('Rejected')).toBeTruthy();
      },
      { timeout: 1000 }
    );
  });

  it('updates status when Delay button is clicked', async () => {
    renderPage('imp-1');

    await waitFor(
      () => {
        expect(screen.getByRole('heading', { name: /Raise test coverage/i })).toBeTruthy();
      },
      { timeout: 1000 }
    );

    fireEvent.click(screen.getByRole('button', { name: /Delay/i }));

    await waitFor(
      () => {
        expect(screen.getByText('Delayed')).toBeTruthy();
      },
      { timeout: 1000 }
    );
  });

  it('has a back link to the improvements list', async () => {
    renderPage('imp-1');

    await waitFor(
      () => {
        expect(screen.getByRole('heading', { name: /Raise test coverage/i })).toBeTruthy();
      },
      { timeout: 1000 }
    );

    const backLink = screen.getByRole('link', { name: /Back to Improvements/i });
    expect(backLink.getAttribute('href')).toBe('/work/stories/improvements');
  });

  it('is mobile responsive with proper touch targets', async () => {
    renderPage('imp-1');

    await waitFor(
      () => {
        expect(screen.getByRole('heading', { name: /Raise test coverage/i })).toBeTruthy();
      },
      { timeout: 1000 }
    );

    const backLink = screen.getByRole('link', { name: /Back to Improvements/i });
    expect(backLink.getAttribute('href')).toBe('/work/stories/improvements');
    expect(backLink.classList.contains('min-h-11')).toBe(true);

    const approveButton = screen.getByRole('button', { name: /Approve/i });
    expect(approveButton.classList.contains('min-h-11')).toBe(true);
    expect(approveButton.classList.contains('w-full')).toBe(true);
    expect(approveButton.classList.contains('sm:w-auto')).toBe(true);
  });
});
