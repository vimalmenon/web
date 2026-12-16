import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SophiaQAPage from './SophiaQAPage';
import { getActionLog, getConversations, getThreads, listQuestions } from '../lib/helios';
import { buildRedirectRoutes } from '../routes/redirects';

const authState = vi.hoisted(() => ({ isAdmin: true, groups: [] as string[] }));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => authState,
}));

vi.mock('../lib/helios', () => ({
  askSophia: vi.fn().mockResolvedValue({ answer: '', sources: [], actions: [] }),
  askSophiaLogs: vi.fn().mockResolvedValue({ answer: '', sources: [], actions: [] }),
  getActionLog: vi.fn().mockResolvedValue([]),
  getConversation: vi.fn().mockResolvedValue([]),
  getConversations: vi.fn().mockResolvedValue([]),
  getThreads: vi.fn().mockResolvedValue([]),
  runAction: vi.fn().mockResolvedValue({ message: '' }),
  listQuestions: vi.fn().mockResolvedValue([]),
  createQuestion: vi.fn(),
  answerQuestion: vi.fn(),
}));

afterEach(cleanup);

function renderPage(initialEntry = '/sophia-qa') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/sophia-qa" element={<SophiaQAPage />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  authState.isAdmin = true;
  authState.groups = [];
  vi.mocked(getThreads).mockResolvedValue([]);
  vi.mocked(getActionLog).mockResolvedValue([]);
  vi.mocked(getConversations).mockResolvedValue([]);
  vi.mocked(listQuestions).mockResolvedValue([]);
});

describe('SophiaQAPage', () => {
  it('renders both sections with full access', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { name: 'Ask Sophia' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Q&A' })).toBeTruthy();
    expect(screen.getByLabelText('Ask a question')).toBeTruthy();
    expect(screen.getByLabelText('Question')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Ask' }).length).toBeGreaterThanOrEqual(2);
  });

  it('restricts Sophia for QA-only groups', async () => {
    authState.groups = ['QA'];
    renderPage();

    expect(await screen.findByText('You do not have access to the Sophia section.')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Ask Sophia' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Q&A' })).toBeTruthy();
    expect(screen.getByLabelText('Question')).toBeTruthy();
  });

  it('restricts QA for Sophia-only groups', async () => {
    authState.groups = ['Sophia'];
    renderPage();

    expect(await screen.findByText('You do not have access to the Q&A section.')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Ask Sophia' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Q&A' })).toBeNull();
    expect(screen.getByLabelText('Ask a question')).toBeTruthy();
  });

  it('renders the no-access message', () => {
    authState.isAdmin = false;
    renderPage();
    expect(screen.getByText('You do not have access to the Sophia or Q&A sections.')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Ask Sophia' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Q&A' })).toBeNull();
  });

  it.each([
    ['/sophia-qa?section=sophia', 'sophia-section'],
    ['/sophia-qa?section=qa', 'qa-section'],
  ])('focuses a permitted deep-linked section', async (entry, id) => {
    renderPage(entry);
    await waitFor(() => expect(document.activeElement?.id).toBe(id));
  });

  it('does not focus an unauthorized deep-linked section', async () => {
    authState.groups = ['QA'];
    renderPage('/sophia-qa?section=sophia');
    await screen.findByText('You do not have access to the Sophia section.');
    expect(document.activeElement?.id).not.toBe('sophia-section');
  });

  it('isolates Sophia initial-load errors from Q&A', async () => {
    vi.mocked(getThreads).mockRejectedValue(new Error('offline'));
    renderPage();

    expect(await screen.findByText('Could not load Sophia history.')).toBeTruthy();
    expect(screen.getByLabelText('Question')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Ask' }).length).toBeGreaterThanOrEqual(2);
  });

  it('isolates Q&A errors from Sophia', async () => {
    vi.mocked(listQuestions).mockRejectedValue(new Error('offline'));
    renderPage();

    expect(await screen.findByText('Could not reach the Q&A backend.')).toBeTruthy();
    expect(screen.getByLabelText('Ask a question')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Ask' }).length).toBeGreaterThanOrEqual(2);
  });

  it.each([
    ['/ask', 'sophia-section'],
    ['/qa', 'qa-section'],
  ])('supports legacy deep link %s', async (entry, id) => {
    render(
      <MemoryRouter initialEntries={[entry]}>
        <Routes>
          {buildRedirectRoutes()}
          <Route path="/sophia-qa" element={<SophiaQAPage />} />
        </Routes>
      </MemoryRouter>
    );
    expect(await screen.findByRole('heading', { name: 'Ask Sophia' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Q&A' })).toBeTruthy();
    await waitFor(() => expect(document.activeElement?.id).toBe(id));
  });
});
