import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Textarea } from './Textarea';

afterEach(cleanup);

describe('Textarea', () => {
  it('renders with value and calls onChange', () => {
    const onChange = vi.fn();
    render(<Textarea value="test" onChange={onChange} />);
    const textarea = screen.getByRole('textbox') as HTMLTextAreaElement;
    expect(textarea).toBeTruthy();
    expect(textarea.value).toBe('test');
    fireEvent.change(textarea, { target: { value: 'new value' } });
    expect(onChange).toHaveBeenCalledWith('new value');
  });

  it('shows clear button when value is not empty', () => {
    const onChange = vi.fn();
    render(<Textarea value="test" onChange={onChange} />);
    const clearButton = screen.getByRole('button', { name: 'Clear input' });
    expect(clearButton).toBeTruthy();
    fireEvent.click(clearButton);
    expect(onChange).toHaveBeenCalledWith('');
  });

  it('hides clear button when value is empty', () => {
    render(<Textarea value="" onChange={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Clear input' })).toBeNull();
  });

  it('applies placeholder', () => {
    render(<Textarea value="" onChange={vi.fn()} placeholder="Enter text" />);
    expect(screen.getByPlaceholderText('Enter text')).toBeTruthy();
  });

  it('applies aria-label', () => {
    render(<Textarea value="" onChange={vi.fn()} aria-label="Custom label" />);
    expect(screen.getByLabelText('Custom label')).toBeTruthy();
  });

  it('applies aria-labelledby', () => {
    render(<Textarea value="" onChange={vi.fn()} aria-labelledby="label-id" />);
    const textarea = screen.getByRole('textbox');
    expect(textarea.getAttribute('aria-labelledby')).toBe('label-id');
  });

  it('applies id', () => {
    render(<Textarea value="" onChange={vi.fn()} id="my-textarea" />);
    const textarea = screen.getByRole('textbox');
    expect(textarea.id).toBe('my-textarea');
  });

  it('applies custom className', () => {
    render(<Textarea value="" onChange={vi.fn()} className="custom-class" />);
    const textarea = screen.getByRole('textbox');
    expect(textarea.className).toContain('custom-class');
  });

  it('has 3 rows by default', () => {
    render(<Textarea value="" onChange={vi.fn()} />);
    const textarea = screen.getByRole('textbox');
    expect(textarea.getAttribute('rows')).toBe('3');
  });
});
