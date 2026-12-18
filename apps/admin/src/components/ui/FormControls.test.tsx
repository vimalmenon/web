import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ClearableInput, Input, Select, Textarea } from './index';

afterEach(cleanup);

describe('Input', () => {
  it('forwards native input props and events', () => {
    const onChange = vi.fn();
    render(<Input type="number" value="5" min={1} onChange={onChange} aria-label="Priority" />);

    const input = screen.getByLabelText('Priority') as HTMLInputElement;
    expect(input.type).toBe('number');
    expect(input.value).toBe('5');
    fireEvent.change(input, { target: { value: '6' } });
    expect(onChange).toHaveBeenCalled();
  });
});

describe('ClearableInput', () => {
  it('renders the value and clear button', () => {
    render(<ClearableInput value="hello" onChange={vi.fn()} aria-label="Search topic" />);

    expect((screen.getByLabelText('Search topic') as HTMLInputElement).value).toBe('hello');
    expect(screen.getByRole('button', { name: 'Clear Search topic' })).toBeTruthy();
  });

  it('clears the value when the clear button is clicked', () => {
    const onChange = vi.fn();
    render(<ClearableInput value="hello" onChange={onChange} aria-label="Search topic" />);

    fireEvent.click(screen.getByRole('button', { name: 'Clear Search topic' }));

    expect(onChange).toHaveBeenCalledWith('');
  });
});

describe('Select', () => {
  it('renders the provided options', () => {
    render(
      <Select
        value="all"
        onChange={vi.fn()}
        options={['all', { value: 'open', label: 'Open' }]}
        aria-label="Tone"
      />
    );

    expect(screen.getByLabelText('Tone')).toBeTruthy();
    expect(screen.getAllByRole('option').length).toBe(2);
  });

  describe('Textarea', () => {
    it('forwards the id and uses referenced text as the accessible name', () => {
      render(
        <>
          <span id="suggestion-label">Suggestion</span>
          <Textarea
            id="suggestion"
            value=""
            onChange={vi.fn()}
            aria-labelledby="suggestion-label"
          />
        </>
      );

      expect(screen.getByRole('textbox', { name: 'Suggestion' }).id).toBe('suggestion');
    });
  });
});
