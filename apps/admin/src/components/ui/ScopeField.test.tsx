import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ScopeField } from './ScopeField';

afterEach(cleanup);

describe('ScopeField', () => {
  it('renders a semantic label associated with the control id', () => {
    render(<ScopeField label="Scope" value="" onChange={vi.fn()} />);

    const label = screen.getByText('Scope');
    const control = screen.getByRole('textbox', { name: 'Scope' });
    expect(label.tagName).toBe('LABEL');
    expect(label.getAttribute('for')).toBe(control.id);
    expect(control.id).toBeTruthy();
  });

  it('supports an explicit id and forwards value/onChange', () => {
    const onChange = vi.fn();
    render(<ScopeField id="custom-scope" label="Scope" value="admin" onChange={onChange} />);

    const control = screen.getByRole('textbox', { name: 'Scope' }) as HTMLInputElement;
    expect(control.id).toBe('custom-scope');
    expect(screen.getByText('Scope').getAttribute('for')).toBe('custom-scope');
    expect(control.value).toBe('admin');
    fireEvent.change(control, { target: { value: 'completeautomate' } });
    expect(onChange).toHaveBeenCalledWith('completeautomate');
  });

  it('renders required and optional flags with required semantics', () => {
    const { rerender } = render(<ScopeField label="Scope" value="" onChange={vi.fn()} required />);
    expect(screen.getByText('(required)')).toBeTruthy();
    expect(screen.getByRole('textbox', { name: 'Scope' }).hasAttribute('required')).toBe(true);

    rerender(<ScopeField label="Scope" value="" onChange={vi.fn()} optional />);
    expect(screen.getByText('(optional)')).toBeTruthy();
    expect(screen.getByRole('textbox', { name: 'Scope' }).hasAttribute('required')).toBe(false);
  });

  it('renders helper text and error with aria-describedby and alert role', () => {
    const { rerender } = render(
      <ScopeField
        id="scope-field"
        label="Scope"
        value=""
        onChange={vi.fn()}
        helperText="Shown to reviewers"
      />
    );
    const input = screen.getByRole('textbox', { name: 'Scope' });
    expect(screen.getByText('Shown to reviewers')).toBeTruthy();
    expect(input.getAttribute('aria-describedby')).toBe('scope-field-helper');
    expect(screen.queryByRole('alert')).toBeNull();

    rerender(
      <ScopeField
        id="scope-field"
        label="Scope"
        value=""
        onChange={vi.fn()}
        helper="Shown to reviewers"
        error="Scope is not allowed"
      />
    );
    const errored = screen.getByRole('textbox', { name: 'Scope' });
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Scope is not allowed');
    expect(errored.getAttribute('aria-invalid')).toBe('true');
    expect(errored.getAttribute('aria-describedby')).toBe('scope-field-helper scope-field-error');
  });

  it('uses full-width and min-h-11 touch-target classes with no fixed pixel widths', () => {
    render(<ScopeField label="Scope" value="" onChange={vi.fn()} />);
    const control = screen.getByRole('textbox', { name: 'Scope' });
    expect(control.classList.contains('w-full')).toBe(true);
    expect(control.classList.contains('min-h-11')).toBe(true);
    expect(control.className).not.toMatch(/(?:w|min-w)-\[\d/);
  });

  it('supports multiline textarea rendering', () => {
    const onChange = vi.fn();
    render(
      <ScopeField
        label="Scope description"
        value="Initial"
        onChange={onChange}
        multiline
        rows={4}
      />
    );
    const control = screen.getByRole('textbox', { name: 'Scope description' });
    expect(control.tagName).toBe('TEXTAREA');
    expect(control.getAttribute('rows')).toBe('4');
    expect(control.classList.contains('w-full')).toBe(true);
    expect(control.classList.contains('min-h-11')).toBe(true);
    fireEvent.change(control, { target: { value: 'Updated' } });
    expect(onChange).toHaveBeenCalledWith('Updated');
  });
});
