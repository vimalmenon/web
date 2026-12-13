import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ConversationDisplay, { type ConversationTurn } from './ConversationDisplay';

describe('ConversationDisplay', () => {
  afterEach(cleanup);

  it('renders nothing when turns are empty', () => {
    const { container } = render(<ConversationDisplay turns={[]} />);

    expect(container.innerHTML).toBe('');
  });

  it('renders the conversation header and each turn', () => {
    const turns: ConversationTurn[] = [
      { question: 'First question', answer: 'First answer' },
      { question: 'Second question', answer: 'Second answer' },
    ];

    render(<ConversationDisplay turns={turns} />);

    expect(screen.getByText('Conversation')).toBeTruthy();
    expect(screen.getByText('First question')).toBeTruthy();
    expect(screen.getByText('First answer')).toBeTruthy();
    expect(screen.getByText('Second question')).toBeTruthy();
    expect(screen.getByText('Second answer')).toBeTruthy();
  });

  it('calls onReset when starting a new conversation', () => {
    const onReset = vi.fn();

    render(
      <ConversationDisplay turns={[{ question: 'Question', answer: 'Answer' }]} onReset={onReset} />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Start new conversation' }));

    expect(onReset).toHaveBeenCalled();
  });

  it('uses a custom reset label', () => {
    render(
      <ConversationDisplay
        turns={[{ question: 'Question', answer: 'Answer' }]}
        resetLabel="Reset chat"
      />
    );

    expect(screen.getByRole('button', { name: 'Reset chat' })).toBeTruthy();
  });
});
