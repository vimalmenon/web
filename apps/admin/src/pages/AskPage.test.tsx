import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  askSophia,
  getActionLog,
  getConversation,
  getConversations,
  getThreads,
} from '../lib/helios';
import AskPage from './AskPage';

vi.mock('../lib/helios', () => ({
  askSophia: vi.fn(),
  askSophiaLogs: vi.fn(),
  getActionLog: vi.fn(),
  getThreads: vi.fn(),
  getConversations: vi.fn(),
  getConversation: vi.fn(),
  runAction: vi.fn(),
}));

describe('AskPage multi-turn', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getThreads).mockResolvedValue([]);
    vi.mocked(getActionLog).mockResolvedValue([]);
    vi.mocked(getConversations).mockResolvedValue([]);
    vi.mocked(askSophia).mockResolvedValue({
      answer: 'A1',
      sources: [],
      actions: [],
      conversation_id: 'conv-1',
    });
  });

  afterEach(cleanup);

  it('submits a question and shows the conversation_id-backed answer', async () => {
    render(<AskPage />);

    fireEvent.change(screen.getByLabelText('Ask a question'), {
      target: { value: 'What is our deployment?' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Ask$/ }));

    await waitFor(() => expect(askSophia).toHaveBeenCalled());

    const call = vi.mocked(askSophia).mock.calls[0];
    expect(call[0]).toBe('What is our deployment?');
    await waitFor(() => expect(screen.getAllByText('A1').length).toBeGreaterThan(0));
  });

  it('passes conversation_id on the second turn', async () => {
    vi.mocked(askSophia)
      .mockResolvedValueOnce({
        answer: 'A1',
        sources: [],
        actions: [],
        conversation_id: 'conv-1',
      })
      .mockResolvedValue({
        answer: 'A2',
        sources: [],
        actions: [],
        conversation_id: 'conv-1',
      });

    render(<AskPage />);

    fireEvent.change(screen.getByLabelText('Ask a question'), {
      target: { value: 'First question?' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Ask$/ }));

    await waitFor(() => expect(askSophia).toHaveBeenCalledTimes(1));

    fireEvent.change(screen.getByLabelText('Ask a question'), {
      target: { value: 'Follow-up?' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Ask$/ }));

    await waitFor(() => expect(askSophia).toHaveBeenCalledTimes(2));

    const second = vi.mocked(askSophia).mock.calls[1];
    expect(second[2]).toBe('conv-1');
  });

  it('shows prior conversations and loads one', async () => {
    vi.mocked(getConversations).mockResolvedValue([
      {
        conversation_id: 'conv-9',
        title: 'Old thread',
        turn_count: 2,
        created_at: '2025-01-01',
        updated_at: '2025-01-02',
      },
    ]);
    vi.mocked(getConversation).mockResolvedValue([
      {
        id: 't1',
        conversation_id: 'conv-9',
        question: 'Q1',
        answer: 'A1',
        sources: [],
        created_at: '2025-01-01',
      },
      {
        id: 't2',
        conversation_id: 'conv-9',
        question: 'Q2',
        answer: 'A2',
        sources: [],
        created_at: '2025-01-02',
      },
    ]);

    render(<AskPage />);

    await screen.findByText('Old thread');
    fireEvent.click(screen.getByRole('button', { name: /Old thread/ }));

    await waitFor(() => expect(getConversation).toHaveBeenCalledWith('conv-9'));
    await waitFor(() => expect(screen.getByText('Q1')).toBeTruthy());
  });

  it('resets the conversation on Start new conversation', async () => {
    render(<AskPage />);
    fireEvent.change(screen.getByLabelText('Ask a question'), {
      target: { value: 'Q-reset' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Ask$/ }));
    const startBtn = await screen.findByRole('button', { name: /Start new conversation/ });
    await waitFor(() => expect(screen.getAllByText('Q-reset').length).toBeGreaterThan(0));
    fireEvent.click(startBtn);
    await waitFor(() => expect(screen.queryByText('Q-reset')).toBeNull());
  });

  it('shows an error when the ask fails', async () => {
    vi.mocked(askSophia).mockRejectedValue(new Error('boom'));
    render(<AskPage />);
    fireEvent.change(screen.getByLabelText('Ask a question'), {
      target: { value: 'Q-err' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Ask$/ }));
    await waitFor(() => expect(screen.getByText(/Could not get an answer/)).toBeTruthy());
  });
});
