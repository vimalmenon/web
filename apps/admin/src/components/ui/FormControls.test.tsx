import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ClearableInput, Select } from './index';

afterEach(cleanup);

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
});
