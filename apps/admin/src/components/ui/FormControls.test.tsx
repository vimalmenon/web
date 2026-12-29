import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import userEvent from '@testing-library/user-event';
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

  it('supports a leading search icon, input id/ref and keyboard shortcut metadata', () => {
    const ref = createRef<HTMLInputElement>();
    render(
      <ClearableInput
        id="search-input"
        inputRef={ref}
        value=""
        onChange={vi.fn()}
        aria-label="Search epics"
        aria-keyshortcuts="Meta+K Control+K"
        leadingIcon={<svg data-testid="search-icon" aria-hidden="true" />}
      />
    );

    const input = screen.getByLabelText('Search epics');
    expect(input.id).toBe('search-input');
    expect(ref.current).toBe(input);
    expect(input.getAttribute('aria-keyshortcuts')).toBe('Meta+K Control+K');
    expect(input.classList.contains('pl-10')).toBe(true);
    expect(screen.getByTestId('search-icon').closest('[aria-hidden="true"]')).toBeTruthy();
  });
});

describe('DateInput', () => {
  it('renders a date picker trigger with shared field styling and accessibility props', () => {
    render(
      <>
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

    const date = screen.getByLabelText<HTMLButtonElement>('Start date');
    expect(date.tagName).toBe('BUTTON');
    expect(date.type).toBe('button');
    expect(date.id).toBe('start-date');
    expect(date.textContent).toBe('January 15, 2026');
    expect(date.disabled).toBe(true);
    expect(date.getAttribute('aria-describedby')).toBe('date-error');
    expect(date.getAttribute('aria-invalid')).toBe('true');
    expect([...date.classList]).toEqual(expect.arrayContaining([...fieldTokens, 'w-full']));
  });

  it('forwards the selected ISO date using the existing input event contract', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <DateInput aria-label="Start date" name="start" value="2026-01-15" onChange={onChange} />
    );

    await user.click(screen.getByRole('button', { name: 'Start date' }));
    await user.click(screen.getByRole('button', { name: /January 16th, 2026/ }));

    expect(onChange).toHaveBeenCalledExactlyOnceWith({
      target: { name: 'start', value: '2026-01-16' },
      currentTarget: { name: 'start', value: '2026-01-16' },
      type: 'change',
    });
  });
});

describe('Select', () => {
  it('styles the combobox trigger and forwards disabled and accessibility props', () => {
    render(
      <>
        <span id="tone-label">Tone</span>
        <Select
          id="tone"
          value="open"
          onChange={vi.fn()}
          options={['all', { value: 'open', label: 'Open' }]}
          aria-labelledby="tone-label"
          aria-describedby="tone-error"
          aria-busy
          aria-invalid
          disabled
          className="w-full"
        />
        <span id="tone-error">Choose another tone</span>
      </>
    );

    const trigger = screen.getByRole<HTMLButtonElement>('combobox', { name: 'Tone' });
    expect(trigger.id).toBe('tone');
    expect(trigger.textContent).toBe('Open');
    expect(trigger.disabled).toBe(true);
    expect(trigger.getAttribute('aria-describedby')).toBe('tone-error');
    expect(trigger.getAttribute('aria-invalid')).toBe('true');
    expect(trigger.getAttribute('aria-busy')).toBe('true');
    expect([...trigger.classList]).toEqual(expect.arrayContaining([...fieldTokens, 'w-full']));
  });

  it.each([
    { selected: 'all', name: 'Open', value: 'open' },
    { selected: 'open', name: 'all', value: 'all' },
  ])('forwards selection of $name to onChange', async ({ selected, name, value }) => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Select
        value={selected}
        onChange={onChange}
        options={['all', { value: 'open', label: 'Open' }]}
        aria-label="Tone"
      />
    );

    await user.click(screen.getByRole('combobox', { name: 'Tone' }));
    await user.click(await screen.findByRole('option', { name }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith(value);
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
