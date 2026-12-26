import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ScopeField } from './ScopeField';
import { ScopeField as BarreledScopeField } from './index';

afterEach(cleanup);

describe('ScopeField', () => {
  it('is exported from the ui barrel and associates its label with the input', () => {
    expect(BarreledScopeField).toBe(ScopeField);
    render(<ScopeField label="Scope" />);
    const input = screen.getByLabelText(/scope/i);
    expect(input.tagName).toBe('INPUT');
  });

  it('renders an optional marker with an aria-hidden asterisk and no required attribute', () => {
    render(<ScopeField label="Scope" />);
    const input = screen.getByLabelText(/scope/i);
    expect(input.hasAttribute('required')).toBe(false);

    // optional marker is visible text
    expect(screen.getAllByText(/optional/i).length).toBeGreaterThan(0);

    // decorative asterisk is aria-hidden
    const asterisk = screen.getByText('*');
    expect(asterisk.getAttribute('aria-hidden')).toBe('true');
  });

  it('applies mobile-first and focus styling to the input', () => {
    render(<ScopeField label="Scope" />);
    const input = screen.getByLabelText(/scope/i);
    expect(input.className).toContain('min-h-11');
    expect(input.className).toContain('w-full');
    expect(input.className).toContain('max-w-full');
    expect(input.className).toContain('focus-visible:outline-2');
  });

  it('updates the value when the user types', () => {
    render(<ScopeField label="Scope" />);
    const input = screen.getByLabelText(/scope/i) as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'infra-scope' } });
    expect(input.value).toBe('infra-scope');
  });

  it('shows error text and marks the input invalid when error is provided', () => {
    render(<ScopeField label="Scope" error="Scope is required for this feature" />);
    expect(screen.getByText(/scope is required for this feature/i)).toBeTruthy();
    const input = screen.getByLabelText(/scope/i);
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });
});
