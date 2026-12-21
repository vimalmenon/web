import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ClearableInput, DateInput, Input, Select, Textarea } from './index';

afterEach(cleanup);

const focusOutline = [
  'focus-visible:outline-2',
  'focus-visible:outline-offset-2',
  'focus-visible:outline-primary',
];
const fieldFocusOutline = [...focusOutline, 'focus-visible:outline-solid'];
const fieldTokens = [
  'min-h-11',
  'px-3',
  'py-2',
  'focus-visible:outline',
  ...fieldFocusOutline,
  'disabled:cursor-not-allowed',
  'disabled:opacity-60',
  'aria-[invalid=true]:border-danger',
];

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

describe('DateInput', () => {
  it('renders a native date field with Input styling and forwards date and accessibility props', () => {
    render(
      <>
        <Input aria-label="Text" className="w-full" />
        <DateInput
          id="start-date"
          aria-label="Start date"
          aria-describedby="date-error"
          aria-invalid
          min="2026-01-01"
          max="2026-01-31"
          value="2026-01-15"
          disabled
          className="w-full"
        />
        <span id="date-error">Choose another date</span>
      </>
    );

    const date = screen.getByLabelText('Start date') as HTMLInputElement;
    expect(date.tagName).toBe('INPUT');
    expect(date.type).toBe('date');
    expect(date.id).toBe('start-date');
    expect(date.value).toBe('2026-01-15');
    expect(date.min).toBe('2026-01-01');
    expect(date.max).toBe('2026-01-31');
    expect(date.disabled).toBe(true);
    expect(date.getAttribute('aria-describedby')).toBe('date-error');
    expect(date.getAttribute('aria-invalid')).toBe('true');
    expect([...date.classList]).toEqual([...screen.getByLabelText('Text').classList]);
    expect([...date.classList]).toEqual(expect.arrayContaining([...fieldTokens, 'w-full']));
  });

  it('forwards changes as native input events', () => {
    const onChange = vi.fn((event: React.ChangeEvent<HTMLInputElement>) => event.target.value);
    render(<DateInput aria-label="Start date" value="2026-01-15" onChange={onChange} />);

    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2026-01-16' } });

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveReturnedWith('2026-01-16');
  });
});

describe('Select', () => {
  it('renders native options with Input styling and forwards disabled and accessibility props', () => {
    render(
      <>
        <Input aria-label="Text" className="w-full" />
        <span id="tone-label">Tone</span>
        <Select
          id="tone"
          value="all"
          onChange={vi.fn()}
          options={['all', { value: 'open', label: 'Open' }]}
          aria-labelledby="tone-label"
          aria-describedby="tone-error"
          aria-invalid
          disabled
          className="w-full"
        />
        <span id="tone-error">Choose another tone</span>
      </>
    );

    const select = screen.getByRole<HTMLSelectElement>('combobox', { name: 'Tone' });
    expect(select.tagName).toBe('SELECT');
    expect(select.id).toBe('tone');
    expect(select.value).toBe('all');
    expect(select.disabled).toBe(true);
    expect(select.getAttribute('aria-describedby')).toBe('tone-error');
    expect(select.getAttribute('aria-invalid')).toBe('true');
    expect([...select.classList]).toEqual([...screen.getByLabelText('Text').classList]);
    expect([...select.classList]).toEqual(expect.arrayContaining([...fieldTokens, 'w-full']));
    expect(Array.from(select.options, ({ value, label }) => ({ value, label }))).toEqual([
      { value: 'all', label: 'all' },
      { value: 'open', label: 'Open' },
    ]);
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
