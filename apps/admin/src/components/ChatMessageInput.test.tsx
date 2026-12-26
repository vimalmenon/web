import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ChatMessageInput from './ChatMessageInput';

describe('ChatMessageInput', () => {
  afterEach(cleanup);

  it('renders the input and default Ask button', () => {
    render(<ChatMessageInput value="" onChange={vi.fn()} onSubmit={vi.fn()} />);

    expect(screen.getByLabelText('Ask a question')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ask' })).toBeTruthy();
  });

  it('calls onSubmit when the non-empty input is submitted', () => {
    const onSubmit = vi.fn();
    const onChange = vi.fn();
    const { rerender } = render(
      <ChatMessageInput value="" onChange={onChange} onSubmit={onSubmit} />
    );
    const input = screen.getByLabelText('Ask a question');

    fireEvent.change(input, { target: { value: 'What is the status?' } });
    rerender(
      <ChatMessageInput value="What is the status?" onChange={onChange} onSubmit={onSubmit} />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Ask' }));

    expect(onSubmit).toHaveBeenCalled();
  });

  it('disables the submit button for empty or whitespace-only values', () => {
    const { rerender } = render(
      <ChatMessageInput value="" onChange={vi.fn()} onSubmit={vi.fn()} />
    );
    const getSubmitButton = () => screen.getByRole('button', { name: 'Ask' }) as HTMLButtonElement;

    expect(getSubmitButton().disabled).toBe(true);

    rerender(<ChatMessageInput value="   " onChange={vi.fn()} onSubmit={vi.fn()} />);

    expect(getSubmitButton().disabled).toBe(true);
  });

  it('disables the submit button while loading', () => {
    render(<ChatMessageInput value="A question" loading onChange={vi.fn()} onSubmit={vi.fn()} />);

    expect((screen.getByRole('button', { name: 'Ask' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('uses custom labels when provided', () => {
    render(
      <ChatMessageInput
        value=""
        ariaLabel="Prompt"
        sendLabel="Send"
        onChange={vi.fn()}
        onSubmit={vi.fn()}
      />
    );

    expect(screen.getByLabelText('Prompt')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Send' })).toBeTruthy();
  });

  it('has explicit aria-labels for accessibility', () => {
    render(<ChatMessageInput value="test" onChange={vi.fn()} onSubmit={vi.fn()} />);

    const submitButton = screen.getByRole('button', { name: 'Ask' });
    expect(submitButton.getAttribute('aria-label')).toBe('Ask');

    const textarea = screen.getByLabelText('Ask a question');
    expect(textarea.getAttribute('aria-label')).toBe('Ask a question');
  });
});
