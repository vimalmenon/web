import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DismissibleActivable } from './DismissibleActivable';

afterEach(cleanup);

describe('DismissibleActivable', () => {
  it('renders children content', () => {
    render(<DismissibleActivable>Test content</DismissibleActivable>);
    expect(screen.getByText('Test content')).toBeTruthy();
  });

  it('does not render controls when no handlers provided', () => {
    render(<DismissibleActivable>Content</DismissibleActivable>);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('renders dismiss button with 44px touch target when onDismiss provided', () => {
    const onDismiss = vi.fn();
    render(<DismissibleActivable onDismiss={onDismiss}>Content</DismissibleActivable>);

    const dismissButton = screen.getByRole('button', { name: 'Dismiss' });
    expect(dismissButton).toBeTruthy();

    // Verify 44px touch target (h-11 w-11 = 44px in Tailwind)
    expect(dismissButton.className).toContain('h-11');
    expect(dismissButton.className).toContain('w-11');
    expect(dismissButton.className).toContain('min-h-11');
    expect(dismissButton.className).toContain('min-w-11');
  });

  it('renders activate button with 44px touch target when onActivate provided', () => {
    const onActivate = vi.fn();
    render(
      <DismissibleActivable onActivate={onActivate} showActivate>
        Content
      </DismissibleActivable>
    );

    const activateButton = screen.getByRole('button', { name: 'Activate' });
    expect(activateButton).toBeTruthy();

    // Verify 44px touch target
    expect(activateButton.className).toContain('h-11');
    expect(activateButton.className).toContain('w-11');
    expect(activateButton.className).toContain('min-h-11');
    expect(activateButton.className).toContain('min-w-11');
  });

  it('calls onDismiss when dismiss button is clicked', () => {
    const onDismiss = vi.fn();
    render(<DismissibleActivable onDismiss={onDismiss}>Content</DismissibleActivable>);

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('calls onActivate when activate button is clicked', () => {
    const onActivate = vi.fn();
    render(
      <DismissibleActivable onActivate={onActivate} showActivate>
        Content
      </DismissibleActivable>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Activate' }));
    expect(onActivate).toHaveBeenCalledTimes(1);
  });

  it('supports custom dismiss label', () => {
    const onDismiss = vi.fn();
    render(
      <DismissibleActivable onDismiss={onDismiss} dismissLabel="Close panel">
        Content
      </DismissibleActivable>
    );

    const button = screen.getByRole('button', { name: 'Close panel' });
    expect(button).toBeTruthy();
  });

  it('supports custom activate label', () => {
    const onActivate = vi.fn();
    render(
      <DismissibleActivable onActivate={onActivate} showActivate activateLabel="Approve">
        Content
      </DismissibleActivable>
    );

    const button = screen.getByRole('button', { name: 'Approve' });
    expect(button).toBeTruthy();
  });

  it('hides dismiss button when showDismiss is false', () => {
    const onDismiss = vi.fn();
    render(
      <DismissibleActivable onDismiss={onDismiss} showDismiss={false}>
        Content
      </DismissibleActivable>
    );

    expect(screen.queryByRole('button', { name: 'Dismiss' })).toBeNull();
  });

  it('renders both buttons when both handlers provided', () => {
    const onDismiss = vi.fn();
    const onActivate = vi.fn();
    render(
      <DismissibleActivable onDismiss={onDismiss} onActivate={onActivate} showActivate>
        Content
      </DismissibleActivable>
    );

    expect(screen.getByRole('button', { name: 'Dismiss' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Activate' })).toBeTruthy();
  });

  it('applies custom className to wrapper', () => {
    const { container } = render(
      <DismissibleActivable className="custom-class">Content</DismissibleActivable>
    );

    const wrapper = container.firstElementChild;
    expect(wrapper?.className).toContain('custom-class');
  });

  it('meets WCAG 2.1 AAA touch target requirements', () => {
    const onDismiss = vi.fn();
    const onActivate = vi.fn();
    render(
      <DismissibleActivable onDismiss={onDismiss} onActivate={onActivate} showActivate>
        Content
      </DismissibleActivable>
    );

    const buttons = screen.getAllByRole('button');

    // All buttons must have 44px minimum touch target
    buttons.forEach((button) => {
      expect(button.className).toContain('min-h-11');
      expect(button.className).toContain('min-w-11');
    });
  });

  it('exports DismissibleActivable from the UI index', async () => {
    const ui = await import('./index');
    expect(typeof ui.DismissibleActivable).toBe('function');
  });
});
