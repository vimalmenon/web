import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Select } from './index';

afterEach(cleanup);

const options = ['Neutral', { value: 'warm', label: 'Warm' }] as const;

describe('Select', () => {
  it('supports a wider mobile-safe options panel', async () => {
    const user = userEvent.setup();
    render(
      <Select
        value="warm"
        options={options}
        onChange={vi.fn()}
        aria-label="Tone"
        contentClassName="w-64 min-w-64 max-w-[calc(100vw-2rem)]"
        viewportClassName="w-full"
      />
    );

    await user.click(screen.getByRole('combobox', { name: 'Tone' }));
    const listbox = screen.getByRole('listbox');
    expect(listbox.className).toContain('w-64');
  });

  it('renders options in order and updates the selected label when the controlled value changes', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = render(<Select value="warm" options={options} onChange={onChange} />);

    const trigger = screen.getByRole('combobox');
    expect(trigger.textContent).toBe('Warm');
    await user.click(trigger);
    const neutral = await screen.findByRole('option', { name: 'Neutral' });
    expect(
      within(screen.getByRole('listbox'))
        .getAllByRole('option')
        .map((option) => option.textContent)
    ).toEqual(['Neutral', 'Warm']);
    await user.click(neutral);
    expect(onChange).toHaveBeenCalledExactlyOnceWith('Neutral');
    expect(trigger.textContent).toBe('Warm');

    rerender(<Select value="Neutral" options={options} onChange={onChange} />);
    expect(trigger.textContent).toBe('Neutral');
  });

  it('selects an empty-string option and displays its label for a controlled empty value', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const optionsWithEmpty = [{ value: '', label: 'Any tone' }, ...options];
    const { rerender } = render(
      <Select value="warm" options={optionsWithEmpty} onChange={onChange} />
    );

    const trigger = screen.getByRole('combobox');
    await user.click(trigger);
    await user.click(await screen.findByRole('option', { name: 'Any tone' }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith('');

    rerender(<Select value="" options={optionsWithEmpty} onChange={onChange} />);
    expect(trigger.textContent).toBe('Any tone');
  });

  it('shows the default or custom placeholder when there is no empty-string option', () => {
    const onChange = vi.fn();
    const { rerender } = render(<Select value="" options={options} onChange={onChange} />);

    const trigger = screen.getByRole('combobox');
    expect(trigger.textContent).toBe('Select an option');
    rerender(<Select value="" options={options} onChange={onChange} placeholder="Pick a tone" />);
    expect(trigger.textContent).toBe('Pick a tone');
  });

  it('does not open when the trigger is disabled', async () => {
    const user = userEvent.setup();
    render(<Select value="warm" options={options} onChange={vi.fn()} disabled />);

    const trigger = screen.getByRole<HTMLButtonElement>('combobox');
    expect(trigger.disabled).toBe(true);
    expect(trigger.classList.contains('disabled:opacity-60')).toBe(true);
    await user.click(trigger);
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(screen.queryByRole('option')).toBeNull();
  });

  it('labels the trigger and appends its error to the existing description without blocking selection', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <>
        <p id="tone-help">Pick the tone to use</p>
        <Select
          value="Neutral"
          options={options}
          onChange={onChange}
          label="Tone"
          error="Choose another tone"
          aria-describedby="tone-help"
        />
      </>
    );

    const trigger = screen.getByRole('combobox', { name: 'Tone' });
    const error = screen.getByRole('alert');
    expect(error.textContent).toBe('Choose another tone');
    expect(trigger.getAttribute('aria-describedby')).toBe(`tone-help ${error.id}`);
    expect(trigger.getAttribute('aria-invalid')).toBe('true');
    expect(trigger.classList.contains('aria-[invalid=true]:border-danger')).toBe(true);

    await user.click(trigger);
    await user.click(await screen.findByRole('option', { name: 'Warm' }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith('warm');
  });

  it('keeps touch targets large and fits the popup to the trigger within the viewport', async () => {
    const user = userEvent.setup();
    render(<Select value="warm" options={options} onChange={vi.fn()} className="w-36" />);

    const trigger = screen.getByRole('combobox');
    expect([...trigger.classList]).toEqual(
      expect.arrayContaining([
        'min-h-11',
        'w-36',
        'focus-visible:outline',
        'focus-visible:outline-2',
        'focus-visible:outline-offset-2',
        'focus-visible:outline-solid',
        'focus-visible:outline-primary',
      ])
    );
    expect(trigger.classList.contains('w-full')).toBe(false);

    await user.click(trigger);
    const option = await screen.findByRole('option', { name: 'Warm' });
    expect(option.classList.contains('min-h-11')).toBe(true);
    expect([...screen.getByRole('listbox').classList]).toEqual(
      expect.arrayContaining(['w-[var(--radix-select-trigger-width)]', 'max-w-[calc(100vw-2rem)]'])
    );
  });

  it('opens via keyboard and selects a different option', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Select value="Neutral" options={options} onChange={onChange} />);

    const trigger = screen.getByRole('combobox');
    await user.tab();
    expect(document.activeElement).toBe(trigger);
    await user.keyboard('{Enter}');
    const warm = await screen.findByRole('option', { name: 'Warm' });
    await user.keyboard('{ArrowDown}');
    await vi.waitFor(() => expect(document.activeElement).toBe(warm));
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledExactlyOnceWith('warm');
  });
});
