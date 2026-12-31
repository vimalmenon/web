// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Callout } from './Callout';

describe('Callout', () => {
  it('renders children with default info variant and role=status', () => {
    render(<Callout>Test message</Callout>);
    expect(screen.getByText('Test message')).toBeTruthy();
    const callout = screen.getByRole('status');
    expect(callout).toBeTruthy();
  });

  it('uses role=alert for error variant', () => {
    const { container } = render(<Callout variant="error">Error occurred</Callout>);
    const callout = container.firstElementChild as HTMLElement;
    expect(callout.getAttribute('role')).toBe('alert');
    expect(screen.getByText('Error occurred')).toBeTruthy();
  });

  it('renders title when provided', () => {
    render(<Callout title="Important">Body text</Callout>);
    expect(screen.getByText('Important')).toBeTruthy();
    expect(screen.getByText('Body text')).toBeTruthy();
  });

  it('does not render title element when title is not provided', () => {
    const { container } = render(<Callout>Just body</Callout>);
    expect(container.querySelector('h3')).toBeNull();
  });

  it('applies className prop', () => {
    const { container } = render(<Callout className="custom-class">Content</Callout>);
    const callout = container.firstElementChild;
    expect(callout?.className).toContain('custom-class');
  });

  it('applies data-testid prop', () => {
    render(<Callout data-testid="my-callout">Content</Callout>);
    expect(screen.getByTestId('my-callout')).toBeTruthy();
  });

  it('uses mobile-first styling (no fixed widths, break-words present)', () => {
    const { container } = render(<Callout>Content</Callout>);
    const callout = container.firstElementChild as HTMLElement;
    const classes = callout.className;
    // Must have w-full (not fixed width)
    expect(classes).toContain('w-full');
    // Must have break-words for text wrapping
    expect(classes).toContain('break-words');
    // Must NOT have fixed pixel widths
    expect(classes).not.toMatch(/w-\[\d+px\]/);
  });

  it('applies variant-specific border and background classes', () => {
    const { container: infoEl } = render(<Callout variant="info">Info</Callout>);
    expect(infoEl.firstElementChild?.className).toContain('border-accent');

    const { container: errorEl } = render(<Callout variant="error">Error</Callout>);
    expect(errorEl.firstElementChild?.className).toContain('border-danger');

    const { container: warnEl } = render(<Callout variant="warning">Warn</Callout>);
    expect(warnEl.firstElementChild?.className).toContain('border-warning');

    const { container: successEl } = render(<Callout variant="success">Ok</Callout>);
    expect(successEl.firstElementChild?.className).toContain('border-success');
  });

  it('allows role override', () => {
    const { container } = render(
      <Callout variant="info" role="alert">
        Urgent info
      </Callout>
    );
    const callout = container.firstElementChild as HTMLElement;
    expect(callout.getAttribute('role')).toBe('alert');
  });
});
