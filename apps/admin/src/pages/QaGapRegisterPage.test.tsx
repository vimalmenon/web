import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import QaGapRegisterPage from './QaGapRegisterPage';
import { listQaGaps, scanQaGaps, triageQaGap, type QaGap } from '../lib/qaGaps';

vi.mock('../lib/qaGaps', () => ({
  listQaGaps: vi.fn(),
  scanQaGaps: vi.fn(),
  triageQaGap: vi.fn(),
}));

const gap: QaGap = {
  id: 'gap-1',
  fingerprint: 'fp',
  category: 'missing_acceptance_criteria',
  severity: 'medium',
  title: 'Story COM-999 is missing acceptance criteria',
  description: 'No real acceptance criteria.',
  evidence: 'state=Backlog',
  subject_type: 'story',
  subject_id: 'COM-999',
  source: 'qa-scanner',
  status: 'open',
  triage_note: '',
  triaged_by: '',
  triaged_at: null,
  first_seen_at: '2026-12-26T08:00:00+00:00',
  last_seen_at: '2026-12-26T08:00:00+00:00',
  seen_count: 1,
  created_at: '2026-12-26T08:00:00+00:00',
  updated_at: '2026-12-26T08:00:00+00:00',
  history: [],
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function renderPage() {
  return render(
    <MemoryRouter>
      <QaGapRegisterPage />
    </MemoryRouter>
  );
}

describe('QaGapRegisterPage', () => {
  it('renders the page and lists registered gaps', async () => {
    vi.mocked(listQaGaps).mockResolvedValue([gap]);
    renderPage();

    expect(screen.getByRole('heading', { name: 'QA Gap Register', level: 1 })).toBeTruthy();
    expect(await screen.findByText(gap.title)).toBeTruthy();
    expect(screen.getByText('Missing acceptance criteria')).toBeTruthy();
    expect(screen.getByText('COM-999')).toBeTruthy();
  });

  it('shows an empty state when no gaps exist', async () => {
    vi.mocked(listQaGaps).mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText('No gaps match these filters.')).toBeTruthy();
  });

  it('shows an error state when the register fails to load', async () => {
    vi.mocked(listQaGaps).mockRejectedValue(new Error('boom'));
    renderPage();
    expect(await screen.findByText('Could not load the QA gap register.')).toBeTruthy();
  });

  it('runs a gap scan and reports the result', async () => {
    vi.mocked(listQaGaps).mockResolvedValue([gap]);
    vi.mocked(scanQaGaps).mockResolvedValue({
      scanned_at: '2026-12-26T08:00:00+00:00',
      created: 2,
      updated: 1,
      suppressed: 0,
      total: 3,
      by_category: {},
      errors: [],
      items: [gap],
    });
    renderPage();
    await screen.findByText(gap.title);
    fireEvent.click(screen.getByRole('button', { name: /Run gap scan/i }));
    expect((await screen.findByRole('status')).textContent).toContain('2 new');
    expect(scanQaGaps).toHaveBeenCalledTimes(1);
  });

  it('accepts a gap and updates its status', async () => {
    vi.mocked(listQaGaps).mockResolvedValue([gap]);
    vi.mocked(triageQaGap).mockResolvedValue({
      ...gap,
      status: 'accepted',
      triage_note: 'will fix',
    });
    renderPage();
    await screen.findByText(gap.title);
    fireEvent.change(screen.getByLabelText('Triage note'), { target: { value: 'will fix' } });
    fireEvent.click(screen.getByRole('button', { name: /Accept gap/i }));
    await waitFor(() => expect(triageQaGap).toHaveBeenCalledWith('gap-1', 'accept', 'will fix'));
    expect(await screen.findByText('accepted')).toBeTruthy();
  });

  it('requires a note before dismissing a gap', async () => {
    vi.mocked(listQaGaps).mockResolvedValue([gap]);
    renderPage();
    await screen.findByText(gap.title);
    const dismiss = screen.getByRole('button', { name: /Dismiss gap/i });
    expect((dismiss as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Triage note'), { target: { value: 'duplicate' } });
    expect((dismiss as HTMLButtonElement).disabled).toBe(false);
  });
});
