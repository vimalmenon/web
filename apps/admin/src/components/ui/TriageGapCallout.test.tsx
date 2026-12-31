import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { TriageGapCallout } from './TriageGapCallout';
import { TriageGapCallout as uiTriageGapCallout } from './index';

afterEach(cleanup);

describe('TriageGapCallout semantic element and barrel export', () => {
  it('renders a div with role="alert" carrying its content and is exported from the ui barrel', () => {
    render(<TriageGapCallout>Triage gap detected</TriageGapCallout>);

    const callout = screen.getByRole('alert');
    expect(callout.tagName).toBe('DIV');
    expect(callout.textContent).toContain('Triage gap detected');
    expect(TriageGapCallout).toBe(uiTriageGapCallout);
  });

  it('renders an optional title above the children', () => {
    render(<TriageGapCallout title="Warning">Content</TriageGapCallout>);

    const title = screen.getByRole('heading', { level: 3 });
    expect(title.textContent).toBe('Warning');
    expect(screen.getByText('Content')).toBeTruthy();
  });
});

describe('TriageGapCallout tone classes', () => {
  it('applies design token classes for each tone', () => {
    const { rerender } = render(<TriageGapCallout tone="info">Info</TriageGapCallout>);
    expect(screen.getByRole('alert').className).toContain('border-info');
    expect(screen.getByRole('alert').className).toContain('bg-badge-info-background');

    rerender(<TriageGapCallout tone="warning">Warning</TriageGapCallout>);
    expect(screen.getByRole('alert').className).toContain('border-warning');
    expect(screen.getByRole('alert').className).toContain('bg-badge-warning-background');

    rerender(<TriageGapCallout tone="danger">Danger</TriageGapCallout>);
    expect(screen.getByRole('alert').className).toContain('border-danger');
    expect(screen.getByRole('alert').className).toContain('bg-badge-danger-background');
  });

  it('defaults to warning tone when no tone is specified', () => {
    render(<TriageGapCallout>Default</TriageGapCallout>);
    expect(screen.getByRole('alert').className).toContain('border-warning');
  });
});

describe('TriageGapCallout mobile-first styling', () => {
  it('applies w-full and break-words to prevent horizontal scroll', () => {
    render(<TriageGapCallout>Content</TriageGapCallout>);
    const callout = screen.getByRole('alert');
    expect(callout.className).toContain('w-full');
    expect(callout.className).toContain('break-words');
  });

  it('accepts a custom className', () => {
    render(<TriageGapCallout className="mt-4">Content</TriageGapCallout>);
    expect(screen.getByRole('alert').className).toContain('mt-4');
  });
});
