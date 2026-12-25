import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Textarea, TextareaPrimitive } from './Textarea';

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

  it('renders the shadcn/ui primitive marker and base token classes', () => {
    render(<Textarea value="" onChange={vi.fn()} />);
    const textarea = screen.getByRole('textbox');
    expect(textarea.getAttribute('data-slot')).toBe('textarea');
    expect([...textarea.classList]).toEqual(
      expect.arrayContaining([
        'min-h-20',
        'w-full',
        'rounded-card',
        'border-border',
        'bg-surface',
        'focus-visible:outline-2',
        'focus-visible:outline-offset-2',
        'focus-visible:outline-solid',
        'focus-visible:outline-primary',
      ])
    );
  });

  it('forwards native textarea props and honors a rows override', () => {
    render(
      <Textarea
        value=""
        onChange={vi.fn()}
        rows={5}
        disabled
        name="notes"
        maxLength={120}
        aria-describedby="notes-help"
        aria-label="Notes"
      />
    );
    const textarea = screen.getByRole('textbox', { name: 'Notes' }) as HTMLTextAreaElement;
    expect(textarea.getAttribute('rows')).toBe('5');
    expect(textarea.disabled).toBe(true);
    expect(textarea.name).toBe('notes');
    expect(textarea.maxLength).toBe(120);
    expect(textarea.getAttribute('aria-describedby')).toBe('notes-help');
  });

  it('keeps clear-button right padding when callers override horizontal padding', () => {
    render(<Textarea value="hello" onChange={vi.fn()} className="px-4 py-2.5" />);
    const textarea = screen.getByRole('textbox');
    expect([...textarea.classList]).toEqual(expect.arrayContaining(['px-4', 'py-2.5', 'pr-12']));
  });

  it('exports the raw shadcn/ui primitive with native event onChange', () => {
    const onChange = vi.fn();
    render(<TextareaPrimitive aria-label="Raw notes" onChange={onChange} rows={2} />);
    const textarea = screen.getByRole('textbox', { name: 'Raw notes' });
    expect(textarea.getAttribute('data-slot')).toBe('textarea');
    expect(textarea.getAttribute('rows')).toBe('2');
    fireEvent.change(textarea, { target: { value: 'raw value' } });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].target.value).toBe('raw value');
  });
});
