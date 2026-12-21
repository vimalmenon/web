import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Skeleton } from './index';
import { Skeleton as StubSkeleton } from './Skeleton';

afterEach(cleanup);

describe('Skeleton', () => {
  it('re-exports the same Skeleton from the stub', () => {
    expect(StubSkeleton).toBe(Skeleton);
  });

  it('hides decorative placeholders from assistive technology', () => {
    const { container } = render(<Skeleton rows={2} decorative />);

    const skeleton = container.firstElementChild;
    expect(skeleton?.getAttribute('aria-hidden')).toBe('true');
    expect(skeleton?.classList.contains('pointer-events-none')).toBe(true);
    expect(skeleton?.classList.contains('select-none')).toBe(true);
    expect(screen.queryByRole('status', { hidden: true })).toBeNull();
    expect(screen.queryByText('Loading')).toBeNull();
    expect(skeleton?.querySelectorAll('.animate-pulse')).toHaveLength(2);
    expect(skeleton?.getAttribute('aria-busy')).toBeNull();
    expect(skeleton?.getAttribute('aria-live')).toBeNull();
  });

  it('exposes no focusable elements in decorative and loading states', () => {
    const focusableSelector =
      'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
    const { container } = render(<Skeleton rows={2} decorative />);
    const decorative = container.firstElementChild as HTMLElement;
    expect(decorative.getAttribute('aria-hidden')).toBe('true');
    expect(decorative.querySelectorAll(focusableSelector)).toHaveLength(0);
    expect(decorative.querySelectorAll('.animate-pulse')).toHaveLength(2);

    cleanup();
    render(<Skeleton />);
    const status = screen.getByRole('status', { name: 'Loading' });
    expect(status.querySelectorAll(focusableSelector)).toHaveLength(0);
    expect(status.getAttribute('aria-hidden')).toBeNull();
    expect(status.querySelectorAll('.animate-pulse')).toHaveLength(3);
  });

  it('exposes a custom loading label', () => {
    const label = 'Loading compliance results';
    render(<Skeleton rows={4} label={label} />);

    const status = screen.getByRole('status', { name: label });
    expect(status.classList.contains('pointer-events-none')).toBe(true);
    expect(status.classList.contains('select-none')).toBe(true);
    expect(status.getAttribute('aria-label')).toBe(label);
    expect(status.getAttribute('aria-busy')).toBe('true');
    expect(status.getAttribute('aria-live')).toBe('polite');
    const placeholders = status.querySelectorAll('.animate-pulse');
    expect(placeholders).toHaveLength(4);
    placeholders.forEach((placeholder) => {
      expect(placeholder.getAttribute('aria-hidden')).toBe('true');
      expect(placeholder.classList.contains('pointer-events-none')).toBe(true);
      expect(placeholder.classList.contains('select-none')).toBe(true);
    });
    expect(within(status).getByText(label, { selector: 'span.sr-only' })).toBeTruthy();
    expect(status.getAttribute('aria-hidden')).toBeNull();
  });

  it('defaults to the Loading label and three placeholders', () => {
    render(<Skeleton />);

    const status = screen.getByRole('status', { name: 'Loading' });
    expect(within(status).getByText('Loading', { selector: 'span.sr-only' })).toBeTruthy();
    expect(status.querySelectorAll('.animate-pulse')).toHaveLength(3);
    expect(status.getAttribute('aria-busy')).toBe('true');
    expect(status.getAttribute('aria-live')).toBe('polite');
  });

  it('does not apply fixed pixel widths to placeholders', () => {
    render(<Skeleton rows={3} />);

    const status = screen.getByRole('status', { name: 'Loading' });
    const placeholders = status.querySelectorAll('.animate-pulse');
    expect(placeholders.length).toBe(3);
    placeholders.forEach((placeholder) => {
      expect(placeholder.className).not.toMatch(/w-\[[0-9]+px\]/);
    });
  });

  it('does not render focusable elements or tabindex attributes', () => {
    const { container } = render(
      <>
        <Skeleton />
        <Skeleton decorative />
      </>
    );

    expect(
      container.querySelectorAll('button, a, link, input, select, textarea, [tabindex]')
    ).toHaveLength(0);
  });
});
