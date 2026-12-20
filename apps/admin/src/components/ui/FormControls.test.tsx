import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ClearableInput, Input, Select, Textarea } from './index';

afterEach(cleanup);

const focusOutline = [
  'focus-visible:outline-2',
  'focus-visible:outline-offset-2',
  'focus-visible:outline-primary',
];
const fieldFocusOutline = [...focusOutline, 'focus-visible:outline-solid'];

describe('Input', () => {
  it('forwards native input props and events', () => {
    const onChange = vi.fn();
    render(<Input type="number" value="5" min={1} onChange={onChange} aria-label="Priority" />);

    const input = screen.getByLabelText('Priority') as HTMLInputElement;
    expect(input.type).toBe('number');
    expect(input.value).toBe('5');
    expect([...input.classList]).toEqual(expect.arrayContaining(fieldFocusOutline));
    fireEvent.change(input, { target: { value: '6' } });
    expect(onChange).toHaveBeenCalled();
  });
});

describe('ClearableInput', () => {
  it('renders the value and a labeled 44px clear button with a visible focus outline', () => {
    render(<ClearableInput value="hello" onChange={vi.fn()} aria-label="Search topic" />);

    expect((screen.getByLabelText('Search topic') as HTMLInputElement).value).toBe('hello');
    const clear = screen.getByRole('button', { name: 'Clear Search topic' });
    expect(clear.getAttribute('aria-label')).toBe('Clear Search topic');
    expect([...clear.classList]).toEqual(
      expect.arrayContaining(['min-h-11', 'min-w-11', ...focusOutline])
    );
  });

  it('clears the value when the clear button is clicked', () => {
    const onChange = vi.fn();
    render(<ClearableInput value="hello" onChange={onChange} aria-label="Search topic" />);

    fireEvent.click(screen.getByRole('button', { name: 'Clear Search topic' }));

    expect(onChange).toHaveBeenCalledWith('');
  });

  it('forwards typed input changes and uses the default clear-button label without aria-label', () => {
    const onChange = vi.fn();
    render(<ClearableInput value="hello" onChange={onChange} />);

    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'world' } });

    expect(onChange).toHaveBeenCalledWith('world');
    expect(screen.getByRole('button', { name: 'Clear input' })).toBeTruthy();
  });
});

describe('Select', () => {
  it('renders the provided options in a 44px control with a visible focus outline', () => {
    render(
      <Select
        value="all"
        onChange={vi.fn()}
        options={['all', { value: 'open', label: 'Open' }]}
        aria-label="Tone"
      />
    );

    const select = screen.getByRole('combobox', { name: 'Tone' });
    expect([...select.classList]).toEqual(
      expect.arrayContaining(['min-h-11', ...fieldFocusOutline])
    );
    expect(screen.getAllByRole('option').length).toBe(2);
  });

  it('forwards selected option changes to onChange', () => {
    const onChange = vi.fn();
    render(
      <Select
        value="all"
        onChange={onChange}
        options={['all', { value: 'open', label: 'Open' }]}
        aria-label="Tone"
      />
    );

    fireEvent.change(screen.getByRole('combobox', { name: 'Tone' }), {
      target: { value: 'open' },
    });

    expect(onChange).toHaveBeenCalledWith('open');
  });
});

describe('Textarea', () => {
  it('forwards the id and uses referenced text as the accessible name', () => {
    render(
      <>
        <span id="suggestion-label">Suggestion</span>
        <Textarea id="suggestion" value="" onChange={vi.fn()} aria-labelledby="suggestion-label" />
      </>
    );

    expect(screen.getByRole('textbox', { name: 'Suggestion' }).id).toBe('suggestion');
  });

  it('renders a labeled 44px clear button and outlines both controls on keyboard focus', () => {
    render(<Textarea value="hello" onChange={vi.fn()} aria-label="Suggestion" />);

    const textarea = screen.getByRole('textbox', { name: 'Suggestion' });
    const clear = screen.getByRole('button', { name: 'Clear input' });
    expect([...textarea.classList]).toEqual(
      expect.arrayContaining(['min-h-20', ...fieldFocusOutline])
    );
    expect(clear.getAttribute('aria-label')).toBe('Clear input');
    expect([...clear.classList]).toEqual(
      expect.arrayContaining(['min-h-11', 'min-w-11', ...focusOutline])
    );
  });
});
